package com.mamtaengineering.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "india_villages", uniqueConstraints = {
        @UniqueConstraint(name = "uq_district_village", columnNames = {"district_id", "name"})
})
public class IndiaVillage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "district_id", nullable = false)
    private IndiaDistrict district;

    @Column(nullable = false, length = 150)
    private String name;

    public IndiaVillage() {}

    public IndiaVillage(IndiaDistrict district, String name) {
        this.district = district;
        this.name = name;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public IndiaDistrict getDistrict() { return district; }
    public void setDistrict(IndiaDistrict district) { this.district = district; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}

