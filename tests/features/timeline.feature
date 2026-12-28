Feature: Timeline
  The same projects, in the order they happened. Wade writes each one once, in the list the projects page uses.

  Scenario: Going from the projects to the timeline and back
    When I open the projects page
    And I choose "the same projects by date"
    Then the timeline opens
    When I choose "The projects page"
    Then I'm back on the projects page

  Scenario: Reading what happened when
    When I open the timeline
    Then I see every project Wade has listed, newest first
    And each one has the month it began, its name, its sentence and its kind
    And search engines and agents can read each month too

  Scenario: Wade adds a project
    Given Wade lists a project that began on "2023-05-06"
    When I open the timeline
    Then it says "May 2023", below everything newer and above everything older

  Scenario: Two projects began in the same month
    Given Wade lists a project that began on "2026-12-25"
    When I open the timeline
    Then it comes after "This site" and before "Puzzle Nook"

  Scenario: Wade publishes a write-up about a project
    Given Wade links a project to its write-up
    When I open the timeline
    Then only projects with a page to read are links
    And following the name of that project takes me to the write-up

  Scenario: Wade forgets when a project began
    Given Wade lists a project without its started
    Then the site isn't built, and Wade is told the project is missing its "started"

  Scenario Outline: Reading it on a <screen>
    Given my screen is <width> pixels wide
    When I open the timeline
    Then each month is <place> the name of its project
    And the list follows the words above it without a gap

    Examples:
      | screen | width | place  |
      | phone  | 390   | above  |
      | laptop | 1280  | beside |

  Scenario: An agent reads the timeline
    Then llms.txt points to the timeline
    And its markdown copy has every project with its month, newest first
