import { siteSettings } from '../config/site';
import { podcastSettings } from '../config/podcast';
import { escapeXml } from '../lib/rss';
import { audioEcoute, dureeFlux, episodePath, getEpisodesDuFlux } from '../lib/podcast';

/**
 * Flux du podcast pour Apple Podcasts, Spotify et les autres applications.
 * Il ne contient que les épisodes dont la date de sortie est passée au moment
 * du build : les reconstructions programmées (rebuild.yml) publient donc les
 * sorties du jeudi sans intervention.
 * Les <guid> sont définitifs : les changer ferait réapparaître les épisodes
 * comme nouveaux chez tous les abonnés.
 */
export async function GET() {
  const now = new Date();
  const episodes = await getEpisodesDuFlux(now);
  const site = siteSettings.siteUrl;
  const abs = (path: string) => new URL(path, site).toString();
  const image = abs(podcastSettings.image);

  const items = await Promise.all(episodes.map(async (episode) => {
    const data = episode.data;
    const page = abs(episodePath(episode));
    const resume = `${data.description}\n\n${podcastSettings.mentionIa} ${podcastSettings.appelPlateformes}`;
    const html = `<p>${escapeXml(data.description)}</p><p>${escapeXml(data.carnet)}</p><p><strong>Votre défi :</strong> ${escapeXml(data.defi)}</p><p>${escapeXml(podcastSettings.mentionIa)} ${escapeXml(podcastSettings.appelPlateformes)}</p><p>Transcription : <a href="${escapeXml(page)}#transcription">${escapeXml(page)}</a></p>`;
    return `    <item>
      <title>${escapeXml(data.title)}</title>
      <description>${escapeXml(resume)}</description>
      <content:encoded><![CDATA[${html}]]></content:encoded>
      <link>${escapeXml(page)}</link>
      <guid isPermaLink="false">lesingedunumerique-podcast-e${String(data.numero).padStart(2, '0')}</guid>
      <pubDate>${data.sortie.toUTCString()}</pubDate>
      <enclosure url="${escapeXml(abs(audioEcoute(data.audio)))}" length="${data.audioBytes}" type="audio/mpeg"/>
      <itunes:title>${escapeXml(data.title)}</itunes:title>
      <itunes:summary>${escapeXml(resume)}</itunes:summary>
      <itunes:duration>${dureeFlux(data.duree)}</itunes:duration>
      <itunes:episodeType>full</itunes:episodeType>
      <itunes:explicit>false</itunes:explicit>
      <itunes:image href="${escapeXml(image)}"/>
      <podcast:transcript url="${escapeXml(page)}#transcription" type="text/html" language="fr"/>
    </item>`;
  }));

  const categories = podcastSettings.categories
    .map((c) => ('sub' in c
      ? `    <itunes:category text="${escapeXml(c.category)}"><itunes:category text="${escapeXml(c.sub)}"/></itunes:category>`
      : `    <itunes:category text="${escapeXml(c.category)}"/>`))
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:podcast="https://podcastindex.org/namespace/1.0">
  <channel>
    <title>${escapeXml(podcastSettings.title)}</title>
    <link>${escapeXml(abs('/podcast/'))}</link>
    <atom:link href="${escapeXml(abs(podcastSettings.feedPath))}" rel="self" type="application/rss+xml"/>
    <description>${escapeXml(podcastSettings.description)}</description>
    <language>fr</language>
    <copyright>© ${now.getFullYear()} ${escapeXml(podcastSettings.author)}</copyright>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <image>
      <url>${escapeXml(image)}</url>
      <title>${escapeXml(podcastSettings.title)}</title>
      <link>${escapeXml(abs('/podcast/'))}</link>
    </image>
    <itunes:author>${escapeXml(podcastSettings.author)}</itunes:author>
    <itunes:owner>
      <itunes:name>${escapeXml(podcastSettings.author)}</itunes:name>
      <itunes:email>${escapeXml(podcastSettings.ownerEmail)}</itunes:email>
    </itunes:owner>
    <itunes:image href="${escapeXml(image)}"/>
    <itunes:summary>${escapeXml(podcastSettings.description)}</itunes:summary>
${categories}
    <itunes:explicit>false</itunes:explicit>
    <itunes:type>episodic</itunes:type>
    <podcast:locked>no</podcast:locked>
${items.join('\n')}
  </channel>
</rss>
`;

  return new Response(body, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
