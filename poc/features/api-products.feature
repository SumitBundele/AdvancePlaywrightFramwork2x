@api
Feature: Product and order API
  As an API consumer
  I want stable product, cart and order contracts
  So that automation can validate business rules without the UI

  @positive @smoke @p0
  Scenario: Product catalogue returns valid products
    When the API client authenticates with valid credentials
    And the API client requests the product catalogue
    Then every product has an id, a display name, a positive price and a currency

  @negative @security @p1
  Scenario: Protected endpoints reject missing credentials
    When the API client logs in with an invalid password
    Then the response status is 401
    When the API client requests the cart without a token
    Then the response status is 401

  @boundary @p1
  Scenario: Cart quantity limits
    Given the API client authenticates with valid credentials
    When the API client adds 11 units of "Aurora Backpack"
    Then the response status is 400
    When the API client adds 10 units of "Aurora Backpack"
    Then the response status is 201
    And the cart item count is 10

  @negative @p2
  Scenario: Out-of-stock product is rejected
    Given the API client authenticates with valid credentials
    When the API client adds "Orbit Notebook" to the cart
    Then the response status is 409

  @regression @p1
  Scenario: Order total is calculated correctly
    Given the API client authenticates with valid credentials
    When the API client adds 2 units of "Aurora Backpack"
    And the API client creates an order for a synthetic customer
    Then the order total equals subtotal plus shipping plus tax
    And the cart is empty after checkout
