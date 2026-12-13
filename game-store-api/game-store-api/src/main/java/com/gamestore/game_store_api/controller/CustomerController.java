package com.gamestore.game_store_api.controller;

import static com.gamestore.game_store_api.error.ApiErrors.conflict;
import static com.gamestore.game_store_api.error.ApiErrors.notFound;

import com.gamestore.game_store_api.model.Customer;
import com.gamestore.game_store_api.model.CustomerOrder;
import com.gamestore.game_store_api.model.LoyaltyAccount;
import com.gamestore.game_store_api.model.Review;
import com.gamestore.game_store_api.repository.CustomerRepository;
import com.gamestore.game_store_api.repository.LoyaltyAccountRepository;
import com.gamestore.game_store_api.repository.OrderRepository;
import com.gamestore.game_store_api.repository.ReviewRepository;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerRepository customers;
    private final LoyaltyAccountRepository loyaltyAccounts;
    private final OrderRepository orders;
    private final ReviewRepository reviews;

    public CustomerController(CustomerRepository customers, LoyaltyAccountRepository loyaltyAccounts,
                              OrderRepository orders, ReviewRepository reviews) {
        this.customers = customers;
        this.loyaltyAccounts = loyaltyAccounts;
        this.orders = orders;
        this.reviews = reviews;
    }

    // GET /api/customers            all customers
    // GET /api/customers?search=an  name or email contains "an"
    @GetMapping
    public List<Customer> list(@RequestParam(required = false) String search) {
        if (search == null || search.isBlank()) {
            return customers.findAll(Sort.by("customerId"));
        }
        return customers.findByFirstNameContainingIgnoreCaseOrLastNameContainingIgnoreCaseOrEmailContainingIgnoreCase(
                search, search, search);
    }

    @GetMapping("/{id}")
    public Customer get(@PathVariable Integer id) {
        return customers.findById(id).orElseThrow(() -> notFound("Customer", id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Customer create(@Valid @RequestBody Customer customer) {
        if (customers.existsByEmailIgnoreCase(customer.getEmail())) {
            throw conflict("A customer with email " + customer.getEmail() + " already exists");
        }
        customer.setCustomerId(null);
        if (customer.getJoinDate() == null) {
            customer.setJoinDate(LocalDate.now());
        }
        return customers.save(customer);
    }

    @PutMapping("/{id}")
    public Customer update(@PathVariable Integer id, @Valid @RequestBody Customer customer) {
        Customer existing = get(id);
        customer.setCustomerId(id);
        if (customer.getJoinDate() == null) {
            customer.setJoinDate(existing.getJoinDate());
        }
        return customers.save(customer);
    }

    // Fails with 409 if the customer has orders (sales history is kept)
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Integer id) {
        customers.delete(get(id));
    }

    @GetMapping("/{id}/orders")
    public List<CustomerOrder> ordersOf(@PathVariable Integer id) {
        get(id);
        return orders.findByCustomerIdOrderByOrderDateDesc(id);
    }

    @GetMapping("/{id}/reviews")
    public List<Review> reviewsOf(@PathVariable Integer id) {
        get(id);
        return reviews.findByCustomerIdOrderByReviewDateDesc(id);
    }

    // ----- Loyalty account (one-to-one) -----

    @GetMapping("/{id}/loyalty")
    public LoyaltyAccount getLoyalty(@PathVariable Integer id) {
        get(id);
        return loyaltyAccounts.findById(id)
                .orElseThrow(() -> notFound("Loyalty account for customer", id));
    }

    // Creates the account if it does not exist yet, otherwise updates it
    @PutMapping("/{id}/loyalty")
    public LoyaltyAccount saveLoyalty(@PathVariable Integer id, @Valid @RequestBody LoyaltyAccount account) {
        Customer customer = get(id);
        LoyaltyAccount existing = loyaltyAccounts.findById(id).orElse(null);
        account.setCustomerId(id);
        if (account.getTier() == null) {
            account.setTier(existing != null ? existing.getTier() : "Basic");
        }
        if (account.getPoints() == null) {
            account.setPoints(existing != null ? existing.getPoints() : 0);
        }
        if (account.getMemberSince() == null) {
            account.setMemberSince(existing != null ? existing.getMemberSince() : LocalDate.now());
        }
        if (account.getMemberSince().isBefore(customer.getJoinDate())) {
            account.setMemberSince(customer.getJoinDate());
        }
        return loyaltyAccounts.save(account);
    }

    @DeleteMapping("/{id}/loyalty")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteLoyalty(@PathVariable Integer id) {
        loyaltyAccounts.delete(getLoyalty(id));
    }
}
