Feature: Pages meant for people
  Wade chooses for each page whether AI is welcome to it. "audience: people" at the top of its markdown asks AI
  to leave it alone. It's a request, not a lock, and people and ordinary search still find the page.

  Scenario: A page for people
    Given Wade publishes a page with "audience: people"
    Then people can open it, and it's in the sitemap
    But it isn't in llms.txt
    And it has no markdown copy
    And robots.txt asks every AI crawler we know of to skip it
    And search results show no text from it

  Scenario: A page for everyone
    Given Wade publishes a page that says nothing about its audience
    Then people can open it, and it's in the sitemap
    And it's in llms.txt, with a markdown copy
    And robots.txt asks nobody to skip it
