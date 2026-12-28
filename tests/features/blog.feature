Feature: Reading the blog
  Posts are dated and the newest comes first. Before there are any, the blog
  says so and points to the feed. Nothing unfinished gets out.

  Scenario: Before the first post
    Given the blog has no posts yet
    When I follow "Blog" at the bottom of the home page
    Then I'm told there's nothing to read yet, and where the RSS feed is
    And the Writing page doesn't list any posts

  Scenario: Finding something to read
    Given the blog has posts
    When I follow "Blog" at the bottom of the home page
    Then I see these posts, in this order:
      | date         | title                    | about                                                 |
      | Dec 5, 2026  | Short & sweet: is 1 < 2? | A test post with "quotes", an ampersand & no headings. |
      | Nov 20, 2026 | Every kind of block      | A test post with one of everything a post can hold.   |
      | Oct 1, 2026  | A post for people        | This sentence is only for people.                     |
    When I pick "Short & sweet: is 1 < 2?"
    Then I can read "One paragraph, and that’s all of it."
    And I can see it was posted on "December 5, 2026"

  Scenario: Coming from the Writing page
    Given the blog has posts
    When I open the Writing page
    Then the newest posts are listed under "From the blog"
    When I pick "Every kind of block"
    Then I can read "A side note, beside the first section."

  Scenario: Getting to a post with the keyboard
    Given the blog has posts
    When I open the blog
    And I press Tab until I'm on "Every kind of block"
    Then I can see where the keyboard is
    When I press Enter
    Then I can read "A side note, beside the first section."

  Scenario Outline: A post on any screen, in <setting>
    Given the blog has posts
    And my device is set to <setting>
    Then the blog and every post fit screens from 320 to 1920 pixels wide
    And the blog and every post are accessible
    And the blog and every post ask no other company for anything

    Examples:
      | setting |
      | light   |
      | dark    |

  Scenario: Reading a post without scripts
    Given the blog has posts
    And my browser doesn't run scripts
    Then the post has all of its words, pictures and captions

  Scenario Outline: A post that isn't ready, because <reason>
    Given Wade has written "<post>", and <reason>
    Then it isn't on the blog, in the feed, in the sitemap or in llms.txt
    And its address leads nowhere

    Examples:
      | post                          | reason                         |
      | A post I haven’t finished     | it's still a draft             |
      | A post from the next century  | its date hasn't come           |

  Scenario: Search engines and agents reading a post
    Given the blog has posts
    Then a post says it's a blog post, by Wade, with its date
    And llms.txt lists the posts that are for everyone under "Blog"
    And each of those has a markdown copy

  Scenario: A post for people
    Given the blog has posts
    Then "A post for people" is on the blog and in the sitemap
    But it isn't in llms.txt, and it has no markdown copy
    And robots.txt asks AI crawlers to skip it
