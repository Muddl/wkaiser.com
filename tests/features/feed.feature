Feature: Following along by RSS
  Someone who adds the feed to their reader gets new posts without coming back to check.
  Posts come whole, except those for people, which are only a title and a link.

  Scenario: Adding the site to a feed reader
    Given the blog has posts
    Then a feed reader can find the feed from every page
    And the feed is well formed, and says where it lives

  Scenario: A feed with nothing in it yet
    Given the blog has no posts yet
    Then a feed reader can find the feed from every page
    And the feed is well formed, and has no posts

  Scenario: Reading a whole post in a feed reader
    Given the blog has posts
    Then the feed has these posts, in this order:
      | title                    | date                            |
      | Short & sweet: is 1 < 2? | Sat, 05 Dec 2026 00:00:00 +0000 |
      | Every kind of block      | Fri, 20 Nov 2026 09:30:00 -0500 |
      | A post for people        | Thu, 01 Oct 2026 00:00:00 +0000 |
    When I read "Every kind of block" in a feed reader
    Then I get the same words as on the site
    And every picture and clip loads
    And every link goes to a full address that works
    And the live figure is a picture with its caption
    And nothing in it needs a script

  Scenario: A post for people, in a feed reader
    Given the blog has posts
    Then the feed says there's "A post for people", and links to it
    But none of its words are in the feed

  Scenario: The site moves to another address
    Given the blog has posts, and the site lives at "https://example.com/folder/"
    Then every address in the feed starts with "https://example.com/folder/"
