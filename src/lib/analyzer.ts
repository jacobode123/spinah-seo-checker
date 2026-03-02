import * as cheerio from 'cheerio';

// Types
export interface SEOResult {
  url: string;
  fetchedAt: string;
  responseTime: number;
  statusCode: number;
  overallScore: number;
  categories: {
    metaData: CategoryResult;
    pageQuality: CategoryResult;
    linkStructure: CategoryResult;
    serverConfig: CategoryResult;
    externalFactors: CategoryResult;
  };
  htmlPreview: {
    title: string;
    description: string;
    url: string;
  };
  onPageScores: {
    metaInfo: number;
    pageQuality: number;
    pageStructure: number;
    linkStructure: number;
    server: number;
    externalFactors: number;
  };
  tasks: TaskItem[];
}

export interface CategoryResult {
  score: number;
  checks: CheckItem[];
}

export interface CheckItem {
  name: string;
  status: 'pass' | 'warning' | 'error' | 'info';
  message: string;
  importance: 'critical' | 'important' | 'minor' | 'info';
  details?: string;
}

export interface TaskItem {
  task: string;
  importance: 'critical' | 'important' | 'minor';
  category: string;
}

// Main analyzer function
export async function analyzeSEO(url: string): Promise<SEOResult> {
  const startTime = Date.now();

  // Normalize URL
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }

  // Fetch the page
  let html: string;
  let statusCode: number;
  let responseHeaders: Headers;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'SphinahSEOChecker/1.0 (compatible; SEO analysis bot)',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
    });

    clearTimeout(timeout);
    statusCode = response.status;
    responseHeaders = response.headers;
    html = await response.text();
  } catch (err: any) {
    throw new Error(
      err.name === 'AbortError'
        ? 'Request timed out. The website took too long to respond.'
        : `Failed to fetch the URL: ${err.message}`
    );
  }

  const responseTime = Date.now() - startTime;
  const $ = cheerio.load(html);

  // Run all analyses
  const metaData = analyzeMetaData($, url);
  const pageQuality = analyzePageQuality($, html);
  const linkStructure = analyzeLinkStructure($, url);
  const serverConfig = analyzeServerConfig(responseHeaders, statusCode, url, responseTime);
  const externalFactors = analyzeExternalFactors($);

  // Calculate scores
  const metaScore = calculateCategoryScore(metaData);
  const qualityScore = calculateCategoryScore(pageQuality);
  const linkScore = calculateCategoryScore(linkStructure);
  const serverScore = calculateCategoryScore(serverConfig);
  const externalScore = calculateCategoryScore(externalFactors);

  const overallScore = Math.round(
    metaScore * 0.25 + qualityScore * 0.25 + linkScore * 0.2 + serverScore * 0.2 + externalScore * 0.1
  );

  // HTML Preview
  const title = $('title').text().trim() || 'No title found';
  const description =
    $('meta[name="description"]').attr('content')?.trim() || 'No description found';

  // Gather tasks
  const allChecks = [
    ...metaData.map((c) => ({ ...c, cat: 'Meta Data' })),
    ...pageQuality.map((c) => ({ ...c, cat: 'Page Quality' })),
    ...linkStructure.map((c) => ({ ...c, cat: 'Link Structure' })),
    ...serverConfig.map((c) => ({ ...c, cat: 'Server Config' })),
    ...externalFactors.map((c) => ({ ...c, cat: 'External' })),
  ];

  const tasks: TaskItem[] = allChecks
    .filter((c) => c.status === 'error' || c.status === 'warning')
    .map((c) => ({
      task: c.message,
      importance: c.status === 'error' ? 'critical' : (c.importance as any),
      category: c.cat,
    }))
    .sort((a, b) => {
      const order: Record<string, number> = { critical: 0, important: 1, minor: 2 };
      return (order[a.importance] ?? 2) - (order[b.importance] ?? 2);
    });

  return {
    url,
    fetchedAt: new Date().toISOString(),
    responseTime,
    statusCode,
    overallScore,
    categories: {
      metaData: { score: metaScore, checks: metaData },
      pageQuality: { score: qualityScore, checks: pageQuality },
      linkStructure: { score: linkScore, checks: linkStructure },
      serverConfig: { score: serverScore, checks: serverConfig },
      externalFactors: { score: externalScore, checks: externalFactors },
    },
    htmlPreview: { title, description, url },
    onPageScores: {
      metaInfo: metaScore,
      pageQuality: qualityScore,
      pageStructure: Math.round((metaScore + qualityScore) / 2),
      linkStructure: linkScore,
      server: serverScore,
      externalFactors: externalScore,
    },
    tasks,
  };
}

// ─── META DATA ANALYSIS ────────────────────────────────────────

function analyzeMetaData($: cheerio.CheerioAPI, url: string): CheckItem[] {
  const checks: CheckItem[] = [];
  const title = $('title').text().trim();
  const metaDesc = $('meta[name="description"]').attr('content')?.trim();
  const canonical = $('link[rel="canonical"]').attr('href');
  const lang = $('html').attr('lang');
  const charset = $('meta[charset]').attr('charset') || $('meta[http-equiv="Content-Type"]').attr('content');
  const viewport = $('meta[name="viewport"]').attr('content');
  const robots = $('meta[name="robots"]').attr('content');
  const ogTitle = $('meta[property="og:title"]').attr('content');
  const ogDesc = $('meta[property="og:description"]').attr('content');
  const ogImage = $('meta[property="og:image"]').attr('content');
  const favicon = $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href');

  // Title
  if (!title) {
    checks.push({ name: 'Title', status: 'error', message: 'Page has no title tag', importance: 'critical' });
  } else if (title.length < 30) {
    checks.push({ name: 'Title', status: 'warning', message: `Title is too short (${title.length} chars). Aim for 50-60 characters.`, importance: 'important', details: title });
  } else if (title.length > 60) {
    checks.push({ name: 'Title', status: 'warning', message: `Title is too long (${title.length} chars). Search engines may truncate it.`, importance: 'important', details: title });
  } else {
    checks.push({ name: 'Title', status: 'pass', message: `Title tag is well optimized (${title.length} chars)`, importance: 'info', details: title });
  }

  // Meta Description
  if (!metaDesc) {
    checks.push({ name: 'Meta Description', status: 'error', message: 'No meta description found. Add one for better search snippets.', importance: 'critical' });
  } else if (metaDesc.length < 120) {
    checks.push({ name: 'Meta Description', status: 'warning', message: `Meta description is short (${metaDesc.length} chars). Aim for 150-160.`, importance: 'important' });
  } else if (metaDesc.length > 160) {
    checks.push({ name: 'Meta Description', status: 'warning', message: `Meta description may be truncated (${metaDesc.length} chars).`, importance: 'minor' });
  } else {
    checks.push({ name: 'Meta Description', status: 'pass', message: `Meta description is well optimized (${metaDesc.length} chars)`, importance: 'info' });
  }

  // Canonical
  if (!canonical) {
    checks.push({ name: 'Canonical URL', status: 'warning', message: 'No canonical URL specified. This can cause duplicate content issues.', importance: 'important' });
  } else {
    checks.push({ name: 'Canonical URL', status: 'pass', message: 'Canonical URL is properly set', importance: 'info', details: canonical });
  }

  // Language
  if (!lang) {
    checks.push({ name: 'Language', status: 'warning', message: 'No language attribute set on the HTML tag.', importance: 'important' });
  } else {
    checks.push({ name: 'Language', status: 'pass', message: `Language is set to "${lang}"`, importance: 'info' });
  }

  // Charset
  if (!charset) {
    checks.push({ name: 'Character Encoding', status: 'warning', message: 'No character encoding specified.', importance: 'minor' });
  } else {
    checks.push({ name: 'Character Encoding', status: 'pass', message: 'Character encoding is properly set', importance: 'info' });
  }

  // Viewport
  if (!viewport) {
    checks.push({ name: 'Viewport', status: 'error', message: 'No viewport meta tag. Page may not be mobile-friendly.', importance: 'critical' });
  } else {
    checks.push({ name: 'Viewport', status: 'pass', message: 'Viewport meta tag is present', importance: 'info' });
  }

  // Open Graph
  const ogChecks: string[] = [];
  if (!ogTitle) ogChecks.push('og:title');
  if (!ogDesc) ogChecks.push('og:description');
  if (!ogImage) ogChecks.push('og:image');

  if (ogChecks.length === 0) {
    checks.push({ name: 'Open Graph', status: 'pass', message: 'All essential Open Graph tags are present', importance: 'info' });
  } else if (ogChecks.length === 3) {
    checks.push({ name: 'Open Graph', status: 'warning', message: 'No Open Graph tags found. Social sharing may look poor.', importance: 'important' });
  } else {
    checks.push({ name: 'Open Graph', status: 'warning', message: `Missing Open Graph tags: ${ogChecks.join(', ')}`, importance: 'minor' });
  }

  // Robots
  if (robots && (robots.includes('noindex') || robots.includes('nofollow'))) {
    checks.push({ name: 'Robots Meta', status: 'warning', message: `Robots meta contains restrictive directives: ${robots}`, importance: 'important' });
  } else {
    checks.push({ name: 'Robots Meta', status: 'pass', message: 'No restrictive robots directives found', importance: 'info' });
  }

  // Favicon
  if (!favicon) {
    checks.push({ name: 'Favicon', status: 'warning', message: 'No favicon found. Add one for better browser tab visibility.', importance: 'minor' });
  } else {
    checks.push({ name: 'Favicon', status: 'pass', message: 'Favicon is present', importance: 'info' });
  }

  // Duplicate meta
  const titles = $('title');
  if (titles.length > 1) {
    checks.push({ name: 'Duplicate Titles', status: 'error', message: `Found ${titles.length} title tags. There should be exactly one.`, importance: 'important' });
  }

  const metaDescs = $('meta[name="description"]');
  if (metaDescs.length > 1) {
    checks.push({ name: 'Duplicate Descriptions', status: 'error', message: `Found ${metaDescs.length} meta descriptions. There should be exactly one.`, importance: 'important' });
  }

  return checks;
}

// ─── PAGE QUALITY ANALYSIS ─────────────────────────────────────

function analyzePageQuality($: cheerio.CheerioAPI, html: string): CheckItem[] {
  const checks: CheckItem[] = [];

  // Content length
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText.split(/\s+/).length;

  if (wordCount < 100) {
    checks.push({ name: 'Content', status: 'error', message: `Very thin content detected (${wordCount} words). Search engines prefer substantial content.`, importance: 'critical' });
  } else if (wordCount < 300) {
    checks.push({ name: 'Content', status: 'warning', message: `Content is relatively short (${wordCount} words). Consider adding more detailed content.`, importance: 'important' });
  } else {
    checks.push({ name: 'Content', status: 'pass', message: `Good content volume with ${wordCount} words`, importance: 'info' });
  }

  // Headings
  const h1s = $('h1');
  const h2s = $('h2');
  const h3s = $('h3');

  if (h1s.length === 0) {
    checks.push({ name: 'H1 Heading', status: 'error', message: 'No H1 heading found. Every page should have exactly one H1.', importance: 'critical' });
  } else if (h1s.length > 1) {
    checks.push({ name: 'H1 Heading', status: 'warning', message: `Found ${h1s.length} H1 headings. Best practice is to have exactly one.`, importance: 'important' });
  } else {
    const h1Text = h1s.first().text().trim();
    checks.push({ name: 'H1 Heading', status: 'pass', message: 'Page has exactly one H1 heading', importance: 'info', details: h1Text });
  }

  if (h2s.length === 0) {
    checks.push({ name: 'Subheadings', status: 'warning', message: 'No H2 subheadings found. Use headings to structure your content.', importance: 'important' });
  } else {
    checks.push({ name: 'Subheadings', status: 'pass', message: `Found ${h2s.length} H2 and ${h3s.length} H3 headings`, importance: 'info' });
  }

  // Heading hierarchy
  const headings: { level: number; text: string }[] = [];
  $('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const tag = $(el).prop('tagName')?.toLowerCase() || '';
    headings.push({ level: parseInt(tag.charAt(1)), text: $(el).text().trim() });
  });

  let hierarchyOk = true;
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) {
      hierarchyOk = false;
      break;
    }
  }

  if (!hierarchyOk) {
    checks.push({ name: 'Heading Hierarchy', status: 'warning', message: 'Heading levels are skipped (e.g. H1 → H3). Use proper hierarchy.', importance: 'minor' });
  } else if (headings.length > 0) {
    checks.push({ name: 'Heading Hierarchy', status: 'pass', message: 'Heading hierarchy is properly structured', importance: 'info' });
  }

  // Images
  const images = $('img');
  let imagesWithoutAlt = 0;
  let imagesTotal = images.length;

  images.each((_, el) => {
    const alt = $(el).attr('alt');
    if (!alt || alt.trim() === '') imagesWithoutAlt++;
  });

  if (imagesTotal === 0) {
    checks.push({ name: 'Images', status: 'warning', message: 'No images found. Visual content can improve engagement.', importance: 'minor' });
  } else if (imagesWithoutAlt > 0) {
    checks.push({ name: 'Image Alt Tags', status: 'error', message: `${imagesWithoutAlt} of ${imagesTotal} images are missing alt attributes.`, importance: 'important' });
  } else {
    checks.push({ name: 'Image Alt Tags', status: 'pass', message: `All ${imagesTotal} images have alt attributes`, importance: 'info' });
  }

  // Paragraph structure
  const paragraphs = $('p');
  const longParagraphs = paragraphs.filter((_, el) => $(el).text().trim().split(/\s+/).length > 150).length;
  if (longParagraphs > 0) {
    checks.push({ name: 'Readability', status: 'warning', message: `${longParagraphs} paragraph(s) are very long. Break them up for readability.`, importance: 'minor' });
  } else if (paragraphs.length > 0) {
    checks.push({ name: 'Readability', status: 'pass', message: 'Paragraph lengths look reasonable', importance: 'info' });
  }

  // Bold/strong usage
  const strongTags = $('strong, b');
  if (strongTags.length === 0 && wordCount > 300) {
    checks.push({ name: 'Text Emphasis', status: 'info', message: 'No bold/strong tags found. Use emphasis to highlight key phrases.', importance: 'minor' });
  } else if (strongTags.length > 0) {
    checks.push({ name: 'Text Emphasis', status: 'pass', message: `Found ${strongTags.length} emphasized text elements`, importance: 'info' });
  }

  // Frames/iframes
  const iframes = $('iframe');
  if (iframes.length > 3) {
    checks.push({ name: 'Iframes', status: 'warning', message: `Page has ${iframes.length} iframes. Too many can slow loading.`, importance: 'minor' });
  }

  // Page size
  const pageSize = new Blob([html]).size;
  const pageSizeKB = Math.round(pageSize / 1024);
  if (pageSizeKB > 500) {
    checks.push({ name: 'Page Size', status: 'warning', message: `HTML size is ${pageSizeKB}KB. Consider reducing for faster loads.`, importance: 'important' });
  } else {
    checks.push({ name: 'Page Size', status: 'pass', message: `HTML size is ${pageSizeKB}KB`, importance: 'info' });
  }

  // Mobile optimization (viewport check)
  const viewport = $('meta[name="viewport"]').attr('content');
  if (viewport) {
    checks.push({ name: 'Mobile Optimization', status: 'pass', message: 'Viewport meta tag configured for mobile devices', importance: 'info' });
  } else {
    checks.push({ name: 'Mobile Optimization', status: 'error', message: 'No viewport meta tag. Page is not mobile optimized.', importance: 'critical' });
  }

  // Social media tags
  const hasOg = $('meta[property^="og:"]').length > 0;
  const hasTwitter = $('meta[name^="twitter:"]').length > 0;
  if (!hasOg && !hasTwitter) {
    checks.push({ name: 'Social Media', status: 'warning', message: 'No social media meta tags found. Sharing will use defaults.', importance: 'minor' });
  } else {
    checks.push({ name: 'Social Media', status: 'pass', message: 'Social media sharing tags are present', importance: 'info' });
  }

  // Average sentence length
  const sentences = bodyText.split(/[.!?]+/).filter((s) => s.trim().length > 5);
  if (sentences.length > 0) {
    const avgSentenceLen = Math.round(bodyText.split(/\s+/).length / sentences.length);
    if (avgSentenceLen > 25) {
      checks.push({ name: 'Sentence Length', status: 'warning', message: `Average sentence is ${avgSentenceLen} words. Aim for under 20 for readability.`, importance: 'minor' });
    } else {
      checks.push({ name: 'Sentence Length', status: 'pass', message: `Average sentence length of ${avgSentenceLen} words is good`, importance: 'info' });
    }
  }

  return checks;
}

// ─── LINK STRUCTURE ANALYSIS ───────────────────────────────────

function analyzeLinkStructure($: cheerio.CheerioAPI, pageUrl: string): CheckItem[] {
  const checks: CheckItem[] = [];
  const links = $('a');
  let internalLinks = 0;
  let externalLinks = 0;
  let nofollow = 0;
  let emptyLinks = 0;
  let linksWithoutText = 0;

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(pageUrl);
  } catch {
    parsedUrl = new URL('https://example.com');
  }

  links.each((_, el) => {
    const href = $(el).attr('href') || '';
    const rel = $(el).attr('rel') || '';
    const text = $(el).text().trim();
    const ariaLabel = $(el).attr('aria-label') || '';

    if (!href || href === '#' || href === 'javascript:void(0)') {
      emptyLinks++;
    } else if (href.startsWith('http') && !href.includes(parsedUrl.hostname)) {
      externalLinks++;
    } else {
      internalLinks++;
    }

    if (rel.includes('nofollow')) nofollow++;
    if (!text && !ariaLabel && !$(el).find('img').length) linksWithoutText++;
  });

  const totalLinks = links.length;

  // Internal links
  if (internalLinks === 0) {
    checks.push({ name: 'Internal Links', status: 'error', message: 'No internal links found. Internal linking helps SEO and navigation.', importance: 'critical' });
  } else {
    checks.push({ name: 'Internal Links', status: 'pass', message: `Found ${internalLinks} internal links`, importance: 'info' });
  }

  // External links
  if (externalLinks === 0 && totalLinks > 5) {
    checks.push({ name: 'External Links', status: 'info', message: 'No external links. Linking to authoritative sources can build trust.', importance: 'minor' });
  } else {
    checks.push({ name: 'External Links', status: 'pass', message: `Found ${externalLinks} external links`, importance: 'info' });
  }

  // Empty links
  if (emptyLinks > 0) {
    checks.push({ name: 'Empty Links', status: 'warning', message: `Found ${emptyLinks} empty or placeholder links (href="#" or empty).`, importance: 'minor' });
  }

  // Links without text
  if (linksWithoutText > 0) {
    checks.push({ name: 'Link Text', status: 'warning', message: `${linksWithoutText} links have no descriptive text or aria-label.`, importance: 'important' });
  } else if (totalLinks > 0) {
    checks.push({ name: 'Link Text', status: 'pass', message: 'All links have descriptive text', importance: 'info' });
  }

  // Nofollow ratio
  if (nofollow > 0) {
    checks.push({ name: 'Nofollow Links', status: 'info', message: `${nofollow} links are marked as nofollow`, importance: 'info' });
  }

  // Total links count
  if (totalLinks > 200) {
    checks.push({ name: 'Total Links', status: 'warning', message: `Page has ${totalLinks} links. Too many links can dilute page authority.`, importance: 'minor' });
  } else {
    checks.push({ name: 'Total Links', status: 'pass', message: `Page has ${totalLinks} total links`, importance: 'info' });
  }

  return checks;
}

// ─── SERVER CONFIGURATION ANALYSIS ─────────────────────────────

function analyzeServerConfig(
  headers: Headers,
  statusCode: number,
  url: string,
  responseTime: number
): CheckItem[] {
  const checks: CheckItem[] = [];

  // Status code
  if (statusCode === 200) {
    checks.push({ name: 'HTTP Status', status: 'pass', message: 'Server returned HTTP 200 OK', importance: 'info' });
  } else if (statusCode >= 300 && statusCode < 400) {
    checks.push({ name: 'HTTP Status', status: 'warning', message: `Server returned redirect (${statusCode})`, importance: 'important' });
  } else {
    checks.push({ name: 'HTTP Status', status: 'error', message: `Server returned error status ${statusCode}`, importance: 'critical' });
  }

  // HTTPS
  if (url.startsWith('https://')) {
    checks.push({ name: 'HTTPS', status: 'pass', message: 'Page is served over HTTPS', importance: 'info' });
  } else {
    checks.push({ name: 'HTTPS', status: 'error', message: 'Page is not served over HTTPS. This is a security and ranking concern.', importance: 'critical' });
  }

  // Response time
  if (responseTime > 3000) {
    checks.push({ name: 'Response Time', status: 'error', message: `Server response took ${responseTime}ms. Should be under 1 second.`, importance: 'critical' });
  } else if (responseTime > 1500) {
    checks.push({ name: 'Response Time', status: 'warning', message: `Response time is ${responseTime}ms. Consider optimizing.`, importance: 'important' });
  } else {
    checks.push({ name: 'Response Time', status: 'pass', message: `Good response time: ${responseTime}ms`, importance: 'info' });
  }

  // Content-Type
  const contentType = headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    checks.push({ name: 'Content Type', status: 'pass', message: 'Content-Type is properly set to text/html', importance: 'info' });
  } else {
    checks.push({ name: 'Content Type', status: 'warning', message: `Unexpected Content-Type: ${contentType}`, importance: 'minor' });
  }

  // Compression
  const encoding = headers.get('content-encoding') || '';
  if (encoding.includes('gzip') || encoding.includes('br') || encoding.includes('deflate')) {
    checks.push({ name: 'Compression', status: 'pass', message: `Content compression is enabled (${encoding})`, importance: 'info' });
  } else {
    checks.push({ name: 'Compression', status: 'warning', message: 'No content compression detected. Enable gzip or brotli.', importance: 'important' });
  }

  // Security headers
  const hsts = headers.get('strict-transport-security');
  if (hsts) {
    checks.push({ name: 'HSTS', status: 'pass', message: 'Strict-Transport-Security header is set', importance: 'info' });
  } else {
    checks.push({ name: 'HSTS', status: 'warning', message: 'No Strict-Transport-Security header. Consider adding HSTS.', importance: 'minor' });
  }

  const xFrame = headers.get('x-frame-options');
  if (xFrame) {
    checks.push({ name: 'X-Frame-Options', status: 'pass', message: 'X-Frame-Options header prevents clickjacking', importance: 'info' });
  }

  const csp = headers.get('content-security-policy');
  if (csp) {
    checks.push({ name: 'Content Security Policy', status: 'pass', message: 'CSP header is configured', importance: 'info' });
  }

  // Cache
  const cacheControl = headers.get('cache-control');
  if (cacheControl) {
    checks.push({ name: 'Cache Control', status: 'pass', message: 'Cache-Control header is set for caching efficiency', importance: 'info' });
  } else {
    checks.push({ name: 'Cache Control', status: 'info', message: 'No Cache-Control header detected', importance: 'minor' });
  }

  return checks;
}

// ─── EXTERNAL FACTORS ANALYSIS ─────────────────────────────────

function analyzeExternalFactors($: cheerio.CheerioAPI): CheckItem[] {
  const checks: CheckItem[] = [];

  // Structured data
  const jsonLd = $('script[type="application/ld+json"]');
  if (jsonLd.length > 0) {
    checks.push({ name: 'Structured Data', status: 'pass', message: `Found ${jsonLd.length} JSON-LD structured data block(s)`, importance: 'info' });
  } else {
    checks.push({ name: 'Structured Data', status: 'warning', message: 'No structured data (JSON-LD) found. Add schema markup for rich snippets.', importance: 'important' });
  }

  // Sitemap reference
  // (We can't check sitemap.xml from here, just note it)
  checks.push({ name: 'Sitemap', status: 'info', message: 'Verify that sitemap.xml is present and submitted to search console', importance: 'info' });

  // Robots.txt
  checks.push({ name: 'Robots.txt', status: 'info', message: 'Verify that robots.txt is configured and accessible', importance: 'info' });

  // Social profiles
  const socialLinks = ['facebook.com', 'twitter.com', 'x.com', 'linkedin.com', 'instagram.com', 'youtube.com'];
  let foundSocial = 0;
  $('a[href]').each((_, el) => {
    const href = $(el).attr('href') || '';
    if (socialLinks.some((s) => href.includes(s))) foundSocial++;
  });

  if (foundSocial > 0) {
    checks.push({ name: 'Social Profiles', status: 'pass', message: `Found links to ${foundSocial} social media profile(s)`, importance: 'info' });
  } else {
    checks.push({ name: 'Social Profiles', status: 'info', message: 'No social media profile links found on the page', importance: 'minor' });
  }

  // Analytics
  const hasAnalytics =
    $('script[src*="google-analytics"]').length > 0 ||
    $('script[src*="googletagmanager"]').length > 0 ||
    $('script[src*="gtag"]').length > 0 ||
    $('script').text().includes('gtag') ||
    $('script').text().includes('_gaq');

  if (hasAnalytics) {
    checks.push({ name: 'Analytics', status: 'pass', message: 'Google Analytics or Tag Manager detected', importance: 'info' });
  } else {
    checks.push({ name: 'Analytics', status: 'info', message: 'No Google Analytics detected. Consider adding analytics tracking.', importance: 'minor' });
  }

  return checks;
}

// ─── SCORE CALCULATOR ──────────────────────────────────────────

function calculateCategoryScore(checks: CheckItem[]): number {
  if (checks.length === 0) return 100;

  let totalWeight = 0;
  let earnedWeight = 0;

  const weights = { critical: 10, important: 5, minor: 2, info: 1 };

  for (const check of checks) {
    const w = weights[check.importance] || 1;
    totalWeight += w;

    if (check.status === 'pass') {
      earnedWeight += w;
    } else if (check.status === 'info') {
      earnedWeight += w * 0.7;
    } else if (check.status === 'warning') {
      earnedWeight += w * 0.3;
    }
    // error = 0
  }

  return totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 50;
}
