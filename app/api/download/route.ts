import { NextRequest, NextResponse } from 'next/server';
import { downloadVideo, getVideoMetadata } from '@/lib/backend-utils';

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();
    if (!url) {
      return NextResponse.json({ success: false, error: 'Thiếu URL' }, { status: 400 });
    }

    // Gọi hàm yt-dlp thật từ backend-utils, đồng thời lấy metadata thật (không dùng số liệu giả)
    try {
      const filename = `video_${Date.now()}.mp4`;
      const [videoPath, metadata] = await Promise.all([
        downloadVideo(url, '/tmp', filename),
        getVideoMetadata(url),
      ]);

      return NextResponse.json({
        success: true,
        videoPath,
        videoData: {
          title: metadata.title || `Video tải về (${filename})`,
          thumbnail: metadata.thumbnail,
          caption: metadata.caption || url,
          views: metadata.viewCount,
          likes: metadata.likeCount,
          comments: metadata.commentCount,
        }
      });
    } catch (e: any) {
      // Bắt lỗi nếu yt-dlp không được cài đặt trong môi trường chạy hoặc lỗi kết nối
      return NextResponse.json({ success: false, error: e.message });
    }

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
