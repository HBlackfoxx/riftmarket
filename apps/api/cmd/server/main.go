package main

import (
	"context"
	"os"
	"os/signal"
	"strings"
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
		StrictRouting: false,
		CaseSensitive: true,
	})

	// Middleware
	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins: strings.Join(cfg.CORSOrigins, ","),
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, DELETE, OPTIONS",
	}))

	// Rate limiting
	app.Use(middleware.RateLimiter(cfg.RateLimit))

	// Initialize handlers
	handlers := handler.NewHandlers(services, cfg, redis, log)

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

	// Listings routes
	listings := v1.Group("/listings")
	listings.Get("/:id", handlers.Listing.GetByID)
	listings.Get("/token/:chainId/:collection/:tokenId", handlers.Listing.GetActiveByToken)
	listings.Get("/collection/:chainId/:collection", handlers.Listing.ListByCollection)
	listings.Post("/", middleware.RequireAuth(), handlers.Listing.Create)
	listings.Delete("/:id", middleware.RequireAuth(), handlers.Listing.Cancel)

	// Offers routes
	offers := v1.Group("/offers")
	offers.Get("/:id", handlers.Offer.GetByID)
	offers.Get("/token/:chainId/:collection/:tokenId", handlers.Offer.ListByToken)
	offers.Get("/collection/:chainId/:collection", handlers.Offer.ListByCollection)
	offers.Get("/maker/:address", handlers.Offer.ListByMaker)
	offers.Get("/highest/:chainId/:collection/:tokenId", handlers.Offer.GetHighestByToken)
	offers.Post("/", middleware.RequireAuth(), handlers.Offer.Create)
	offers.Delete("/:id", middleware.RequireAuth(), handlers.Offer.Cancel)

	// Tokens routes
	tokens := v1.Group("/tokens")
	tokens.Get("/:chainId/:collection/:tokenId", handlers.Token.GetByID)
	tokens.Get("/collection/:chainId/:collection", handlers.Token.ListByCollection)
	tokens.Get("/owner/:address", handlers.Token.ListByOwner)

	// Wallet routes (Alchemy-powered NFT lookup)
	wallet := v1.Group("/wallet")
	wallet.Get("/:address/nfts", handlers.Wallet.GetOwnedNFTs)
	wallet.Get("/nft/:chainId/:contract/:tokenId", handlers.Wallet.GetNFTMetadata)

	// Collections routes
	colls := v1.Group("/collections")
	colls.Get("/", handlers.Collection.List)
	colls.Get("/:chainId/:address", handlers.Collection.GetByAddress)
	colls.Get("/:chainId/:address/stats", handlers.Collection.GetStats)
	colls.Post("/:chainId/:address/stats/refresh", handlers.Collection.RefreshStats)
	colls.Post("/import", handlers.Collection.Import)

	// GraphQL routes
	app.Post("/graphql", handlers.GraphQL.Handler)
	if cfg.Environment == "development" {
		app.Get("/graphql", handlers.GraphQL.Playground)
	}

	// WebSocket routes
	app.Get("/ws", handlers.WebSocket.Handle)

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
