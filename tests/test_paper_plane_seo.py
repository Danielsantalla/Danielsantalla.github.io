import json
import re
import struct
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class PaperPlaneSeoTests(unittest.TestCase):
    def test_game_metadata_and_accessible_information(self):
        html = (ROOT / 'playground/paper-plane/index.html').read_text()
        self.assertIn('rel="canonical" href="https://danielsantalla.com/playground/paper-plane/"', html)
        self.assertIn('name="twitter:card" content="summary_large_image"', html)
        self.assertIn('property="og:image" content="https://danielsantalla.com/assets/paper-plane-social.png"', html)
        self.assertNotIn('id="about-game-open"', html)
        self.assertIn("location.hash==='#about-game'", html)
        gallery = (ROOT / 'playground/index.html').read_text()
        self.assertIn('href="./paper-plane/#about-game"', gallery)
        self.assertIn('<dialog id="about-game" aria-labelledby="about-game-title">', html)
        self.assertIn('id="result-actions"', html)
        self.assertIn('id="share-score" type="button" aria-label="Share your score"', html)
        self.assertIn('id="retry" type="button">PLAY AGAIN</button>', html)
        game_js = (ROOT / 'playground/paper-plane/game.js').read_text()
        self.assertIn("navigator.share({title:'Paper Plane',text,url})", game_js)
        self.assertIn('navigator.clipboard.writeText(message)', game_js)
        self.assertIn('function createScoreCard(run,bestScore)', game_js)
        self.assertIn('navigator.share({files:[file],text:message})', game_js)
        self.assertIn("drawSkin(c,run.skin)", game_js)
        self.assertIn("gameAnalytics('score_share_card'", game_js)
        self.assertIn('utm_source=paper_plane_share', game_js)
        self.assertIn('id="share-bonus"', html)
        self.assertIn('function claimShareBonus(run,progress,quota,now=Date.now())', game_js)
        self.assertIn('claimShareBonus(run,progress,quota)', game_js)
        self.assertIn('run.shareBonusClaimed=true', game_js)
        self.assertIn('queueResultReward(bonus,shareScoreButton)', game_js)
        self.assertIn('How to play', html)
        self.assertIn('Frequently asked questions', html)
        schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S).group(1))
        game = next(x for x in schema['@graph'] if x['@type'] == 'VideoGame')
        self.assertTrue(game['isAccessibleForFree'])
        self.assertEqual(game['url'], 'https://danielsantalla.com/playground/paper-plane/')
        image = (ROOT / 'assets/paper-plane-social.png').read_bytes()
        self.assertEqual(image[:8], b'\x89PNG\r\n\x1a\n')
        self.assertEqual(struct.unpack('>II', image[16:24]), (1200, 630))

if __name__ == '__main__':
    unittest.main()
