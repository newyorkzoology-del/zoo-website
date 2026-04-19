require('dotenv').config();
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Fetch all resources in a folder (fixed folder mode)
async function fetchFolder(folderPath) {
  let resources = [];
  let nextCursor = null;
  do {
    const opts = { max_results: 500 };
    if (nextCursor) opts.next_cursor = nextCursor;
    const result = await cloudinary.api.resources_by_asset_folder(folderPath, opts);
    resources = resources.concat(result.resources);
    nextCursor = result.next_cursor || null;
  } while (nextCursor);
  return resources;
}

// Recursively get all subfolders at any depth under a folder
async function getAllSubfolders(folderPath) {
  try {
    const result = await cloudinary.api.sub_folders(folderPath);
    const immediate = result.folders.map(f => f.path);
    let all = [...immediate];
    for (const sub of immediate) {
      const deeper = await getAllSubfolders(sub);
      all = all.concat(deeper);
    }
    return all;
  } catch (e) {
    return [];
  }
}

async function updateManifest() {
  console.log('Connecting to Cloudinary...\n');

  // ── PROJECT IMAGES ──────────────────────────────────────────
  // Recursively get every folder nested under Zoo/Projects
  const allFolders = await getAllSubfolders('Zoo/Projects');
  allFolders.sort(); // alphabetical keeps project order consistent
  console.log(`Found project folders:\n  ${allFolders.join('\n  ') || 'none'}`);

  // Sort folders so that within each project, subfolders appear alphabetically
  // (ensures Lookbook < Set design, etc.)
  allFolders.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));

  // Helper: extract leading integer from a public_id basename for numeric sort
  function numericKey(publicId) {
    const base = (publicId || '').split('/').pop();
    const match = base.match(/^(\d+)/);
    return match ? parseInt(match[1], 10) : Infinity;
  }

  let scrollerImages = [];
  for (const folder of allFolders) {
    const resources = await fetchFolder(folder);
    // Sort numerically by leading number in filename, then alphabetically as fallback
    resources.sort((a, b) => {
      const nA = numericKey(a.public_id);
      const nB = numericKey(b.public_id);
      if (nA !== nB) return nA - nB;
      return (a.public_id || '').localeCompare(b.public_id || '');
    });
    // Use the top-level project folder name (Zoo/Projects/PROJECTNAME/...) as alt
    const projectName = folder.split('/')[2] || folder.split('/').pop();
    resources.forEach(r => {
      // Convert PDFs to JPG so they render in <img> tags (Cloudinary handles this automatically)
      const url = r.secure_url.replace(/\.pdf$/i, '.jpg');
      scrollerImages.push({ url, alt: projectName });
    });
  }

  // ── LOGOS ────────────────────────────────────────────────────
  const logoResources = await fetchFolder('Zoo/Logos');
  const logos = logoResources.map(r => ({
    // e_trim strips transparent/whitespace borders so CSS height = actual visual content
    url: r.secure_url.replace('/upload/', '/upload/e_trim/'),
    alt: (r.public_id || '').split('/').pop().replace(/[-_]/g, ' ')
  }));

  // ── WRITE JSON ───────────────────────────────────────────────
  const assetsDir = path.join(__dirname, 'assets');
  fs.writeFileSync(path.join(assetsDir, 'scroller-images.json'), JSON.stringify(scrollerImages, null, 2));
  fs.writeFileSync(path.join(assetsDir, 'scroller-logos.json'), JSON.stringify(logos, null, 2));

  // Per-project JSON for the projects page scrollers
  const projectsDir = path.join(assetsDir, 'projects');
  if (!fs.existsSync(projectsDir)) fs.mkdirSync(projectsDir);

  const byProject = {};
  scrollerImages.forEach(img => {
    const slug = img.alt.toLowerCase().replace(/\s+/g, '-');
    if (!byProject[slug]) byProject[slug] = [];
    byProject[slug].push(img);
  });
  for (const [slug, imgs] of Object.entries(byProject)) {
    fs.writeFileSync(path.join(projectsDir, `${slug}.json`), JSON.stringify(imgs, null, 2));
    console.log(`  ✓  projects/${slug}.json  (${imgs.length} images)`);
  }

  console.log(`\n✓  ${scrollerImages.length} project images written`);
  console.log(`✓  ${logos.length} logos written`);
  console.log('\nDone. Refresh the site to see updates.');
}

updateManifest().catch(err => {
  console.error('✗  Error:', err.message);
  process.exit(1);
});
