Feature: Demos
  A demo is a graphics idea someone can try, with the thinking beside it. It works with a pointer, a finger or a
  keyboard, stays still until someone touches it, and is a picture with a caption when scripts are off.

  Scenario: Finding a demo
    Given I'm on the home page
    When I choose "Demos" in the menu
    And I choose "Shading with dots" from the list
    Then the demo opens, and the menu still shows I'm in "Demos"

  Scenario Outline: Filling squares with the pointer
    Given I'm trying the demo about dots
    When I point <across> of the way across the squares
    Then exactly <filled> of the 16 squares are filled
    And the small pattern is just as full
    And the squares say "<filled> of 16 filled."

    Examples:
      | across | filled |
      | 0%     | 0      |
      | 25%    | 4      |
      | 75%    | 12     |
      | 100%   | 16     |

  Scenario: Filling squares with the keyboard
    Given I'm trying the demo about dots
    When I press these keys on the squares: ArrowRight, ArrowUp
    Then exactly 7 of the 16 squares are filled
    When I press these keys on the squares: ArrowLeft
    Then exactly 6 of the 16 squares are filled
    When I press these keys on the squares: End, ArrowRight
    Then exactly 16 of the 16 squares are filled
    When I press these keys on the squares: Home, ArrowDown
    Then exactly 0 of the 16 squares are filled

  Scenario: Starting again
    Given I'm trying the demo about dots
    When I press these keys on the squares: End
    And I press Reset under the squares
    Then the squares are as I found them

  Scenario: Comparing the two ways to shade a ball
    Given I'm trying the demo about dots
    When I move the line all the way to the left
    Then the whole ball is shaded with dots
    And the ball says "Every dot has its own cutoff."
    When I move the line all the way to the right
    Then the whole ball is flat patches
    And the ball says "Every dot has the same cutoff, halfway."
    When I press Reset under the ball
    Then the ball is as I found it

  Scenario: Moving the line with the keyboard
    Given I'm trying the demo about dots
    When I press these keys on the ball: ArrowRight
    Then the line is at 55
    When I press these keys on the ball: Home
    Then the whole ball is shaded with dots

  Scenario: Using a finger on a phone
    Given I'm trying the demo about dots on a phone
    When I tap three quarters of the way across the squares
    Then exactly 12 of the 16 squares are filled
    When I drag a finger sideways to a quarter of the way across the squares
    Then exactly 4 of the 16 squares are filled
    And the page hasn't moved
    When I swipe up over the squares
    Then the page scrolls

  Scenario: The device turns dark
    Given I'm trying the demo about dots
    When my device turns dark
    Then both figures are drawn in the dark colors

  Scenario: Nothing moves until it's touched
    Given I'm trying the demo about dots
    When I leave it alone for a second
    Then the squares are as I found them
    And the ball is as I found it

  Scenario: Scripts are off
    Given my browser doesn't run scripts
    When I open the demo about dots
    Then both figures are pictures, each with its caption
