package com.mamtaengineering.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "service_types", uniqueConstraints = {
        @UniqueConstraint(name = "uq_brand_service", columnNames = {"brand_id", "name"})
})
public class ServiceType {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public ServiceType() {}

    public ServiceType(Brand brand, String name, String category, boolean active) {
        this.brand = brand;
        this.name = name;
        this.category = category;
        this.active = active;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Brand getBrand() { return brand; }
    public void setBrand(Brand brand) { this.brand = brand; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}

