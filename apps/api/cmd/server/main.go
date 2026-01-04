package main

import (
	"context"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/riftmarket/api/internal/config"
	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/handler"
	"github.com/riftmarket/api/internal/middleware"
	"github.com/riftmarket/api/internal/repository"
	"github.com/riftmarket/api/internal/service"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/cors"
	"github.com/gofiber/fiber/v3/middleware/logger"
	"github.com/gofiber/fiber/v3/middleware/recover"
	"go.uber.org/zap"
)

func main() {
	// Initialize logger
	zapLogger, _ := zap.NewProduction()
	if os.Getenv("API_ENV") == "development" {
		zapLogger, _ = zap.NewDevelopment()
	}
	defer zapLogger.Sync()
	log := zapLogger.Sugar()

	// Load configuration
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("Failed to load config: %v", err)
	}

	// Connect to database
	db, err := database.NewPostgres(cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("Failed to connect to database: %v", err)
	}
	defer db.Close()

	// Connect to Redis
	redis, err := database.NewRedis(cfg.RedisURL)
	if err != nil {
		log.Fatalf("Failed to connect to Redis: %v", err)
	}
	defer redis.Close()

	// Initialize repositories
	repos := repository.NewRepositories(db)

	// Initialize services
	services := service.NewServices(repos, redis, cfg)

	// Create Fiber app
	app := fiber.New(fiber.Config{
		AppName:       "Riftmarket API",
		ReadTimeout:   30 * time.Second,
		WriteTimeout:  30 * time.Second,
		IdleTimeout:   120 * time.Second,
		StrictRouting: true,
		CaseSensitive: true,
	})

	// Middleware
	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: cfg.CORSOrigins,
		AllowHeaders: []string{"Origin", "Content-Type", "Accept", "Authorization"},
		AllowMethods: []string{"GET", "POST", "PUT", "DELETE", "OPTIONS"},
	}))

	// Rate limiting
	app.Use(middleware.RateLimiter(cfg.RateLimit))

	// Initialize handlers
	handlers := handler.NewHandlers(services, cfg)

	// Health routes
	app.Get("/health", handlers.Health.Check)
	app.Get("/health/ready", handlers.Health.Ready)

	// API v1 routes
	v1 := app.Group("/api/v1")

	// Auth routes
	auth := v1.Group("/auth")
	auth.Get("/nonce", handlers.Auth.GetNonce)
	auth.Post("/verify", handlers.Auth.Verify)
	auth.Post("/logout", handlers.Auth.Logout)

	// GraphQL routes
	app.Post("/graphql", handlers.GraphQL.Handler)
	if cfg.Environment == "development" {
		app.Get("/graphql", handlers.GraphQL.Playground)
	}

	// Start server
	go func() {
		addr := cfg.Host + ":" + cfg.Port
		log.Infof("Server starting on %s", addr)
		if err := app.Listen(addr); err != nil {
			log.Fatalf("Failed to start server: %v", err)
		}
	}()

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Info("Shutting down server...")

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	if err := app.ShutdownWithContext(ctx); err != nil {
		log.Errorf("Server forced to shutdown: %v", err)
	}

	log.Info("Server stopped")
}
