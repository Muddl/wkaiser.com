Feature: Getting from the site to Wade and the work
  Someone who looked Wade up can reach a profile from any page, and each project leads to the real thing.

  Scenario: Every page leads to Wade's profiles
    When I look at the bottom of every page
    Then I can go on to Wade's LinkedIn and GitHub

  Scenario: Every project leads somewhere
    Given I'm on the home page
    Then every project has a line about it and leads to its code, its site or its write-up
