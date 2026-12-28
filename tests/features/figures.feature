Feature: Figures you can move
  A live figure is for an idea that's easier to feel than to read. It works with a pointer and with a keyboard,
  and it's still a picture with a caption when its script doesn't arrive.

  Scenario: Dragging a corner of the triangle
    Given I'm reading the sample write-up
    When I drag the top corner of the triangle
    Then the triangle changes shape
    When I press Reset
    Then the triangle is back as it was

  Scenario: Moving a corner with the keyboard
    Given I'm reading the sample write-up
    When I pick corner 2 with the keyboard
    Then the figure says "Corner 2 picked."
    When I press the right arrow key
    Then the triangle changes shape

  Scenario: Seeing how much each corner counts
    Given I'm reading the sample write-up
    When I point at the middle of the triangle
    Then the figure says how much each corner counts there
    When I point outside the triangle
    Then the figure says "Outside the triangle."

  Scenario: Moving the light on the home page
    Given I'm on the home page
    When I move across the picture to the right
    Then the light is on the right
    When I press the left arrow key
    Then the light moves a little to the left

  Scenario: The script for a figure never arrives
    Given the script for the triangle gets lost on the way
    When I read the sample write-up
    Then I see a picture of the triangle and its caption
