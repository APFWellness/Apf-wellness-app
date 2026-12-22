export type DemoVideo =
  | { kind: "youtube" | "vimeo"; src: string; thumb: string | null }
  | { kind: "file"; src: string; thumb: null }
  | { kind: "none"; src: ""; thumb: null };

export function demoVideo(videoUrl: string | null | undefined, mediaId: string | null | undefined): DemoVideo {
  if (videoUrl) {
    const embed = embedUrl(videoUrl);
    if (embed) return embed;
    if (/^https:\/\//i.test(videoUrl)) return { kind: "file", src: videoUrl, thumb: null };
    if (/^http:\/\//i.test(videoUrl)) return { kind: "file", src: videoUrl.replace(/^http:\/\//i, "https://"), thumb: null };
  }
  if (mediaId) return { kind: "file", src: `/api/media/${mediaId}`, thumb: null };
  return { kind: "none", src: "", thumb: null };
}

function embedUrl(url: string): DemoVideo | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtu.be") {
      const id = host === "youtu.be" ? parsed.pathname.slice(1) : parsed.searchParams.get("v");
      if (id && /^[\w-]{6,}$/.test(id)) {
        return { kind: "youtube", src: `https://www.youtube.com/embed/${id}`, thumb: `https://img.youtube.com/vi/${id}/hqdefault.jpg` };
      }
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = parsed.pathname.split("/").filter(Boolean).pop() ?? "";
      if (/^\d+$/.test(id)) {
        return { kind: "vimeo", src: `https://player.vimeo.com/video/${id}`, thumb: null };
      }
    }
    return null;
  } catch {
    return null;
  }
}
