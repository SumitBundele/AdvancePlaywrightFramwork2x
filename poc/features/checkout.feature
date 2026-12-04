@checkout @ui
Feature: Checkout
  As a signed-in shopper with items in my cart
  I want to enter synthetic customer details
  So that I can place an order safely

  Background:
    Given the shopper is on the login page
    And the shopper logs in with valid credentials
    And the shopper adds "Aurora Backpack" to the cart
    And the shopper opens the cart
    And the shopper proceeds to checkout

  @positive @e2e @smoke @p0
  Scenario: Complete checkout with synthetic customer data
    When the shopper enters valid synthetic customer details
    And the shopper places the order
    Then the order confirmation is displayed
    And the order id starts with "ORD-"

  @negative @p1
  Scenario: Missing postal code is rejected
    When the shopper enters synthetic customer details without a postal code
    And the shopper places the order
    Then the error "Postal code is required." is shown

  @boundary @p1
  Scenario: Four-character postal code is accepted
    When the shopper enters synthetic customer details with postal code "AB12"
    And the shopper places the order
    Then the order confirmation is displayed

  @boundary @p1
  Scenario: Three-character postal code is rejected
    When the shopper enters synthetic customer details with postal code "AB1"
    And the shopper places the order
    Then the error "Postal code must be 4-10 letters or numbers." is shown

  @regression @p1
  Scenario: Order total includes subtotal, shipping and tax
    When the shopper enters valid synthetic customer details
    And the shopper places the order
    Then the order total equals subtotal plus shipping plus 8 percent tax
