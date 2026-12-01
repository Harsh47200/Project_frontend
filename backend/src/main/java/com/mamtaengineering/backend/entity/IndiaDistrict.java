package com.mamtaengineering.backend.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "india_districts", uniqueConstraints = {
        @UniqueConstraint(name = "uq_state_district", columnNames = {"state_id", "name"})
})
public class IndiaDistrict {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "state_id", nullable = false)
    private IndiaState state;

    @Column(nullable = false, length = 120)
    private String name;

    public IndiaDistrict() {}

    public IndiaDistrict(IndiaState state, String name) {
        this.state = state;
        this.name = name;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public IndiaState getState() { return state; }
    public void setState(IndiaState state) { this.state = state; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
}

