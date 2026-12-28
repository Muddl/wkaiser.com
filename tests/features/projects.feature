Feature: Projects
  One page lists what Wade has made. Each project says what it's for in a sentence and where to find it.
  It gets a link of its own once there's a page to read about it, and it looks finished without one.

  Scenario: Finding the projects
    When I choose Projects from the menu on the home page
    Then I see every project Wade has listed, in the order he chose
    And each one says what it's for, what kind of thing it is and where to find it

  Scenario: Going from a project to its code
    When I open the projects page
    And I follow "go_toy_renderer on GitHub"
    Then I arrive at "https://github.com/Muddl/go_toy_renderer"

  Scenario: A project with nothing to read about it yet
    Given Wade lists a project without a write-up
    When I open the projects page
    Then the name of that project isn't a link
    But it still says what it's for and where to find it

  Scenario: Wade publishes a write-up about a project
    Given Wade links a project to its write-up
    When I open the projects page
    Then the write-up's drawing is beside that project
    And following the name of that project takes me to the write-up

  Scenario Outline: Wade forgets a detail
    Given Wade lists a project without its <detail>
    Then the site isn't built, and Wade is told the project is missing its "<detail>"

    Examples:
      | detail |
      | line   |
      | kind   |

  Scenario: Using only the keyboard
    When I open the projects page
    Then the Tab key takes me through every link in the list, in order

  Scenario: An agent reads the list
    Then llms.txt points to the projects page
    And its markdown copy has every project, with the same words and links
