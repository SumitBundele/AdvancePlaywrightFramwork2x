@cart @ui
Feature: Shopping cart
  As a signed-in shopper
  I want to manage the products in my cart
  So that I can review my basket before checkout

  Background:
    Given the shopper is on the login page
    And the shopper logs in with valid credentials

  @positive @smoke @p0
  Scenario: Add a product to the cart
    When the shopper adds "Aurora Backpack" to the cart
    Then the cart badge shows "1"
    And the cart contains "Aurora Backpack"

  @regression @p1
  Scenario: Remove one of two products
    When the shopper adds "Aurora Backpack" to the cart
    And the shopper adds "Nimbus Bike Light" to the cart
    And the shopper removes "Aurora Backpack" from the cart
    Then the cart contains "Nimbus Bike Light"
    And the cart does not contain "Aurora Backpack"

  @boundary @p1
  Scenario: Maximum quantity boundary
    When the shopper adds "Aurora Backpack" to the cart
    And the shopper sets the quantity of "Aurora Backpack" to 10
    Then the quantity of "Aurora Backpack" is 10
    When the shopper sets the quantity of "Aurora Backpack" to 11
    Then the error "Maximum 10 units per product." is shown

  @negative @p2
  Scenario: Checkout is blocked for an empty cart
    When the shopper opens the cart without adding a product
    And the shopper proceeds to checkout
    Then the error "Your cart is empty. Add a product before checking out." is shown

  @negative @p2
  Scenario: Out-of-stock product cannot be added
    Then the product "Orbit Notebook" is marked out of stock
