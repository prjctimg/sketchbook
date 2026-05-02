import { MetadataRoute } from 'next';

export default function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://skchbk.prjctimg.me';
  
  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 1.0,
    },
  ];
}
