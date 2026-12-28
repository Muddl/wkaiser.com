Feature: Write-ups appear when they're ready
  Wade publishes a write-up once a project has settled. Until the first one, nobody is sent to an empty page.

  Scenario: Nothing is published yet
    Given every write-up is still a draft
    Then no page mentions Writing
    And the drafts aren't online

  Scenario: The first write-up
    Given Wade publishes a page that says nothing about its audience
    Then the menu and the home page lead to it
