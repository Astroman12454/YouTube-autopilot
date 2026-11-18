import unittest
from buffer_preview import video_post_query

class BufferMetadataTests(unittest.TestCase):
    def setUp(self):
        self.data={"title":"A Case History", "text":"A documented case.\n#TrueCrime"}
        self.url="https://res.cloudinary.com/demo/video/upload/v123/final.mp4"
    def test_youtube_has_required_category_title_and_ai(self):
        q=video_post_query("youtube",self.data,self.url,"yt-id")
        self.assertIn('categoryId: "24"',q)
        self.assertIn('title: "A Case History"',q)
        self.assertIn('madeForKids: false',q)
        self.assertIn('isAiGenerated: true',q)
        self.assertIn('saveToDraft: true',q)
    def test_instagram_reel_type_and_ai(self):
        q=video_post_query("instagram",self.data,self.url,"ig-id")
        self.assertIn('type: reel',q)
        self.assertIn('shouldShareToFeed: true',q)
        self.assertIn('isAiGenerated: true',q)
    def test_tiktok_ai_label(self):
        q=video_post_query("tiktok",self.data,self.url,"tt-id")
        self.assertIn('tiktok: { isAiGenerated: true }',q)
    def test_youtube_invalid_title(self):
        with self.assertRaises(ValueError):
            video_post_query("youtube",{"title":"<bad>","text":"hi"},self.url,"yt")
    def test_sanitize_escaped_text(self):
        q=video_post_query("tiktok",{"title":"a","text":'A "quote"\nline'},self.url,"tt")
        self.assertIn('\\\"quote\\\"',q)
    def test_requires_https(self):
        with self.assertRaises(ValueError):
            video_post_query("youtube",self.data,"http://example.com/vid.mp4","yt")

if __name__=="__main__":
    unittest.main()
