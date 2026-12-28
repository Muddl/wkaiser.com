Feature: Reading the site
  The words come first. They're there on any device, in light or dark, and before any script runs.

  Scenario: Scripts are off
    Given my browser doesn't run scripts
    Then every page has all of its words

  Scenario Outline: My device is set to <setting>
    Given my device is set to <setting>
    When I open the home page
    Then the page is <look>
    And the picture is drawn in the same colors

    Examples:
      | setting | look                     |
      | light   | ink on banknote paper    |
      | dark    | cream on coffee          |

  Scenario: The first line on a phone
    Given my screen is as wide as a phone's
    When I open the home page
    Then no word in the middle of its title is on a line by itself

  Scenario: The device turns dark while I'm reading
    Given my device is set to light
    And I'm on the home page
    When my device turns dark
    Then the page is cream on coffee
    And the picture is drawn in the same colors

  Scenario: The page I want isn't there
    When I open an address that doesn't exist
    Then I'm told "That page isn’t here"
    And I can go on to the home page
    And I can go on to everything Wade has written
