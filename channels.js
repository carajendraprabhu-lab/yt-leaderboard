// Runs on the server (Vercel). Your API key stays here and never reaches the browser.
const HANDLES = 'mrbeast tseries cocomelon setindia vladandniki stokestwins kidsdianashow kimpro828 likenastyaofficial alejoigoa zeemusiccompany wwe goldminestelefilms pewdiepie sonysab alanchikinchow blackpink zeetv chuchutv topperguild a4a4a4a4 klbrobijurithvik1 markrober bts pinkfong zamzam_brotherss_official tseriesbhaktisagar fedevigevani cristiano hybelabels toysandcolors tipsofficial colorstv zhong 5minutecraftsyoutube justinbieber bispobrunoleonardo anayakandhal aajtak issei0806 filmigaane harpalgeoofficial sonymusicindia yrf infobellshindirhymes elreinoinfantil yoloaventuras wavemusicindia arydigitalasia celinedept'.split(' ');

const API = 'https://www.googleapis.com/youtube/v3/channels';
let IDS = null; // channel IDs, looked up once and remembered while the server stays warm

async function yt(params) {
  const res = await fetch(API + '?' + new URLSearchParams({ ...params, key: process.env.YT_API_KEY }));
  const json = await res.json();
  if (!res.ok) throw new Error((json.error && json.error.message) || 'YouTube request failed');
  return json;
}

module.exports = async (req, res) => {
  try {
    if (!process.env.YT_API_KEY) throw new Error('YT_API_KEY is not set');
    if (!IDS) {
      const found = await Promise.all(HANDLES.map(h =>
        yt({ part: 'id', forHandle: '@' + h }).then(j => j.items && j.items[0] && j.items[0].id)
      ));
      IDS = found.filter(Boolean); // handles YouTube does not recognise are skipped
    }
    const data = await yt({ part: 'snippet,statistics', id: IDS.join(','), maxResults: 50 });
    const channels = data.items.map(c => ({
      id: c.id,
      name: c.snippet.title,
      handle: c.snippet.customUrl || '',
      logo: ((c.snippet.thumbnails || {}).medium || (c.snippet.thumbnails || {}).default || {}).url || '',
      country: c.snippet.country || '',
      joined: (c.snippet.publishedAt || '').slice(0, 4),
      subs: Number(c.statistics.subscriberCount) || 0,
      views: Number(c.statistics.viewCount) || 0,
      videos: Number(c.statistics.videoCount) || 0
    })).filter(c => c.subs > 0).sort((a, b) => b.subs - a.subs);
    // Every visitor shares one YouTube check per minute, which keeps you far under the free limit.
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=120');
    res.status(200).json({ updated: Date.now(), channels });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
};
