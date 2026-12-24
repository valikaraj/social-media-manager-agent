// YouTube Data API v3 provider: public channel, video and comment data.
// Quota (10,000 units/day free): channels/videos/playlistItems/commentThreads cost 1 unit, search costs 100.
import type { Channel, Video, Comment, Provider } from "./types.ts";

const API = "https://www.googleapis.com/youtube/v3/";

export class YouTube implements Provider {
  readonly platform = "youtube";
  private key: string;
  constructor(key: string) { this.key = key; }

  private async get(path: string, params: Record<string, string | number>) {
    const u = new URL(API + path);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
    u.searchParams.set("key", this.key);
    const r = await fetch(u, { cf: { cacheTtl: 900, cacheEverything: true } } as RequestInit);
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) {
      const reason = j?.error?.errors?.[0]?.reason || r.status;
      if (reason === "quotaExceeded") throw new Error("YouTube's daily data limit is used up. Try again tomorrow.");
      if (reason === "commentsDisabled") throw new Error("Comments are turned off for this video.");
      throw new Error(`YouTube API error: ${j?.error?.message || reason}`);
    }
    return j;
  }

  /** Accepts @handle, a channel URL, a channel id (UC...), or a name to search for. */
  async findChannel(query: string): Promise<Channel> {
    let q = query.trim();
    const m = q.match(/youtube\.com\/(?:(@[\w.-]+)|channel\/(UC[\w-]{22}))/i);
    if (m) q = m[1] || m[2];
    let params: Record<string, string>;
    if (/^UC[\w-]{22}$/.test(q)) params = { id: q };
    else if (q.startsWith("@")) params = { forHandle: q };
    else {
      const s = await this.get("search", { part: "snippet", type: "channel", q, maxResults: 1 });
      const id = s.items?.[0]?.snippet?.channelId;
      if (!id) throw new Error(`No YouTube channel found for "${query}".`);
      params = { id };
    }
    const j = await this.get("channels", { part: "snippet,statistics,contentDetails", ...params });
    const c = j.items?.[0];
    if (!c) throw new Error(`No YouTube channel found for "${query}".`);
    return {
      platform: "youtube", id: c.id, name: c.snippet.title, handle: c.snippet.customUrl || "",
      description: (c.snippet.description || "").slice(0, 600), country: c.snippet.country || "",
      created_at: c.snippet.publishedAt,
      followers: c.statistics.hiddenSubscriberCount ? null : Number(c.statistics.subscriberCount),
      total_views: Number(c.statistics.viewCount), total_posts: Number(c.statistics.videoCount),
      uploads_id: c.contentDetails?.relatedPlaylists?.uploads,
    };
  }

  async recentVideos(channelId: string, max: number): Promise<Video[]> {
    const ch = await this.findChannel(channelId);
    const ids: string[] = [];
    let page = "";
    while (ids.length < max && ch.uploads_id) {
      const j = await this.get("playlistItems", { part: "contentDetails", playlistId: ch.uploads_id, maxResults: 50, ...(page ? { pageToken: page } : {}) });
      for (const it of j.items || []) ids.push(it.contentDetails.videoId);
      page = j.nextPageToken; if (!page) break;
    }
    return this.videos(ids.slice(0, max));
  }

  async videos(ids: string[]): Promise<Video[]> {
    const out: Video[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const j = await this.get("videos", { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(",") });
      for (const v of j.items || []) out.push(toVideo(v));
    }
    return out;
  }

  async comments(videoId: string, max: number): Promise<Comment[]> {
    const j = await this.get("commentThreads", { part: "snippet", videoId, order: "relevance", maxResults: Math.min(max, 100), textFormat: "plainText" });
    return (j.items || []).map((t: any) => {
      const s = t.snippet.topLevelComment.snippet;
      return { text: String(s.textDisplay).slice(0, 500), likes: Number(s.likeCount || 0), replies: Number(t.snippet.totalReplyCount || 0), published_at: s.publishedAt };
    });
  }

  async searchTopic(query: string, max: number, days: number): Promise<Video[]> {
    const after = new Date(Date.now() - days * 864e5).toISOString();
    const j = await this.get("search", { part: "snippet", type: "video", q: query, order: "viewCount", publishedAfter: after, maxResults: Math.min(max, 25) });
    return this.videos((j.items || []).map((i: any) => i.id.videoId));
  }
}

function toVideo(v: any): Video {
  const views = Number(v.statistics?.viewCount || 0), likes = Number(v.statistics?.likeCount || 0), comments = Number(v.statistics?.commentCount || 0);
  const days = Math.max(1, (Date.now() - Date.parse(v.snippet.publishedAt)) / 864e5);
  const dur = isoSeconds(v.contentDetails?.duration || "PT0S");
  return {
    id: v.id, url: `https://www.youtube.com/watch?v=${v.id}`, title: v.snippet.title, channel: v.snippet.channelTitle,
    published_at: v.snippet.publishedAt, weekday_utc: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(v.snippet.publishedAt).getUTCDay()],
    hour_utc: new Date(v.snippet.publishedAt).getUTCHours(),
    duration_sec: dur, format: dur <= 180 ? "short" : "long",
    views, likes, comments, views_per_day: Math.round(views / days),
    engagement_rate: views ? Number(((likes + comments) / views * 100).toFixed(2)) : 0,
    tags: (v.snippet.tags || []).slice(0, 15), description: String(v.snippet.description || "").slice(0, 300),
  };
}

export function isoSeconds(iso: string): number {
  const m = iso.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + (+(m[4] || 0));
}
