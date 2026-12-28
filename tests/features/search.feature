Feature: Being found by search engines
  Someone who searches for Wade should find this site. These scenarios visit the site as it goes online, without drafts,
  the way a search engine does: from robots.txt to the sitemap to each page, with scripts off.

  Scenario: A search engine visits
    Given the site as it goes online
    When a search engine follows robots.txt to the sitemap and opens every page
    Then every page may be listed, under its own address
    And every page has a title and a description that no other page has
    And following the links from the home page finds the same pages

  Scenario: An address that doesn't exist
    Given the site as it goes online
    When a search engine opens an address that doesn't exist
    Then it's told that the page is missing and shouldn't be listed

  Scenario: Placeholder words have to go online again
    Given the site as it goes online, with placeholder = true
    When a search engine follows robots.txt to the sitemap and opens every page
    Then no page may be listed
