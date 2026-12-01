package com.mamtaengineering.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "machine_models", uniqueConstraints = {
        @UniqueConstraint(name = "uq_brand_model", columnNames = {"brand_id", "model_name"})
})
public class MachineModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id", nullable = false)
    private Brand brand;

    @Column(name = "model_name", nullable = false, length = 120)
    private String modelName;

    @Column(nullable = false, length = 80)
    private String category;

    @Column(name = "is_active", nullable = false)
    private boolean active = true;

    public MachineModel() {}

    public MachineModel(Brand brand, String modelName, String category, boolean active) {
        this.brand = brand;
        this.modelName = modelName;
        this.category = category;
        this.active = active;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Brand getBrand() { return brand; }
    public void setBrand(Brand brand) { this.brand = brand; }

    public String getModelName() { return modelName; }
    public void setModelName(String modelName) { this.modelName = modelName; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}

