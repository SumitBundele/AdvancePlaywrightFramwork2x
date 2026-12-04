@login @ui
Feature: User login
  As a registered shopper
  I want to sign in with my demo credentials
  So that I can access the product catalogue

  Background:
    Given the shopper is on the login page

  @positive @smoke @p0
  Scenario: Valid credentials grant access to the inventory
    When the shopper logs in with valid credentials
    Then the inventory page is displayed
    And the cart link is available

  @negative @p1
  Scenario: Invalid password is rejected
    When the shopper logs in with an invalid password
    Then the error "Invalid username or password." is shown
    And the shopper remains on the login page

  @boundary @p1
  Scenario: Whitespace-only username is rejected
    When the shopper enters "   " as the username and a valid password
    Then the error "Username is required." is shown

  @negative @security @p1
  Scenario: Locked account cannot sign in
    When the shopper logs in with the locked account
    Then the error "Account is locked. Contact support." is shown
