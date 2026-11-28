package com.mamtaengineering.backend;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;

@SpringBootApplication
public class BackendApplication {

    private static int SERVER_PORT;

    @Value("${server.port:8080}")
    public void setServerPort(int port) {
        SERVER_PORT = port;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        System.out.println("JCB API running"
                + (SERVER_PORT != 0 ? (" on PORT " + SERVER_PORT) : "") + " 🚀");
    }

    public static void main(String[] args) {
        SpringApplication.run(BackendApplication.class, args);
    }
}
