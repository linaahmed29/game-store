package com.gamestore.game_store_api.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;

// One-to-one with Customer: customer_id is both the primary key and a foreign key
@Entity
@Table(name = "loyalty_account")
public class LoyaltyAccount {

    @Id
    @Column(name = "customer_id")
    private Integer customerId;

    @Pattern(regexp = "Basic|Plus|Premium", message = "must be Basic, Plus or Premium")
    private String tier;

    @Min(0)
    private Integer points;

    private LocalDate memberSince;

    public Integer getCustomerId() { return customerId; }
    public void setCustomerId(Integer customerId) { this.customerId = customerId; }

    public String getTier() { return tier; }
    public void setTier(String tier) { this.tier = tier; }

    public Integer getPoints() { return points; }
    public void setPoints(Integer points) { this.points = points; }

    public LocalDate getMemberSince() { return memberSince; }
    public void setMemberSince(LocalDate memberSince) { this.memberSince = memberSince; }
}
