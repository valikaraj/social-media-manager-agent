// Platform-neutral shapes, so another source (Instagram) can be added as a second Provider.
export interface Channel {
  platform: string; id: string; name: string; handle: string; description: string; country: string; created_at: string;
  followers: number | null; total_views: number; total_posts: number; uploads_id?: string;
}
export interface Video {
  id: string; url: string; title: string; channel: string; published_at: string; weekday_utc: string; hour_utc: number;
  duration_sec: number; format: "short" | "long"; views: number; likes: number; comments: number;
  views_per_day: number; engagement_rate: number; tags: string[]; description: string;
}
export interface Comment { text: string; likes: number; replies: number; published_at: string; }
export interface Provider {
  readonly platform: string;
  findChannel(query: string): Promise<Channel>;
  recentVideos(channelId: string, max: number): Promise<Video[]>;
  comments(videoId: string, max: number): Promise<Comment[]>;
  searchTopic(query: string, max: number, days: number): Promise<Video[]>;
}
