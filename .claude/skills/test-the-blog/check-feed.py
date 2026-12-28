"""Reads feeds with the W3C's feed checker and with feedparser, a Python library that reads feeds.

python check-feed.py path/to/feedvalidator feed.xml [more.xml ...]
"""
import sys

sys.path.insert(0, sys.argv[1] + "/src")
import feedparser
import feedvalidator
from feedvalidator.formatter.text_plain import Formatter
from feedvalidator.logging import Error, SelfDoesntMatchLocation, Warning

failed = False
for name in sys.argv[2:]:
    text = open(name, encoding="utf-8").read()
    events = feedvalidator.validateString(text, firstOccurrenceOnly=1)["loggedEvents"]
    # A file on disk is never at the address the feed gives for itself.
    problems = [e for e in events if isinstance(e, (Error, Warning)) and not isinstance(e, SelfDoesntMatchLocation)]
    feed = feedparser.parse(text)
    failed = failed or bool(problems) or bool(feed.bozo)
    print(f"{name}: {len(problems)} problems, {len(feed.entries)} posts")
    for line in Formatter(problems):
        print("  " + line)
    if feed.bozo:
        print(f"  feedparser: {feed.bozo_exception}")
    for post in feed.entries:
        size = len(post.content[0].value) if "content" in post else 0
        print(f"  {post.published} | {post.title} | {size} characters of text")
sys.exit(failed)
