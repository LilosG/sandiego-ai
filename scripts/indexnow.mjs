/** Tells Bing and other IndexNow engines about every URL in the live sitemap. Run after a deploy: npm run indexnow */
const host = 'sandiego-ai.com';
const key = 'df026cd54c3d6508081f3673c1e8d227'; // Public by design: matches public/<key>.txt

const keyFile = await fetch(`https://${host}/${key}.txt`);
if (!keyFile.ok || (await keyFile.text()).trim() !== key) throw new Error('Key file is not live yet. Wait for the deploy, then run again.');
const sitemap = await fetch(`https://${host}/sitemap.xml`);
if (!sitemap.ok) throw new Error(`Sitemap returned ${sitemap.status}`);
const urlList = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key, urlList }),
});
if (!response.ok) throw new Error(`IndexNow returned ${response.status}: ${await response.text()}`);
console.log(`Submitted ${urlList.length} URLs (HTTP ${response.status}).`);
