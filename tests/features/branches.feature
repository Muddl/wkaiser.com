Feature: Which branch goes where
  Finished work gathers on develop. main is what's online, so only a release, a hotfix or a security fix goes there.

  Scenario: A finished feature goes into develop
    Given a branch "feature/timeline" started from develop
    When I open a pull request into develop
    Then it's allowed

  Scenario: A feature can't skip the release
    Given a branch "feature/timeline" started from develop
    When I open a pull request into main
    Then it's stopped with "change the base of this pull request to develop."

  Scenario: develop needs a release branch to go online
    When I open a pull request from develop into main
    Then it's stopped with "To publish develop, start a release/ branch from it."

  Scenario: A release goes into main
    Given a branch "release/2027-01-04" started from develop
    When I open a pull request into main
    Then it's allowed

  Scenario: A release can't undo a hotfix
    Given a branch "release/2027-01-04" started from develop
    And a hotfix reached main after that
    When I open a pull request into main
    Then it's stopped with "Merge main into release/2027-01-04 first."
    When I merge main into the branch
    And I open a pull request into main
    Then it's allowed

  Scenario: A hotfix goes into main
    Given a branch "hotfix/broken-link" started from main
    When I open a pull request into main
    Then it's allowed

  Scenario: A hotfix can't bring unreleased work along
    Given a branch "hotfix/broken-link" started from develop
    When I open a pull request into main
    Then it's stopped with "Start the hotfix from main."

  Scenario: main goes back into develop after a release or a hotfix
    When I open a pull request from main into develop
    Then it's allowed

  Scenario: A security fix from Dependabot goes into main
    Given a branch "dependabot/npm_and_yarn/playwright-1.2.3" started from main
    When I open a pull request into main
    Then it's allowed
