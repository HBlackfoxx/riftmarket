package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/config"
	"github.com/riftmarket/api/internal/service"
)

// GraphQLHandler handles GraphQL requests
type GraphQLHandler struct {
	services *service.Services
	cfg      *config.Config
}

// NewGraphQLHandler creates a new GraphQL handler
func NewGraphQLHandler(services *service.Services, cfg *config.Config) *GraphQLHandler {
	return &GraphQLHandler{services: services, cfg: cfg}
}

// Handler handles GraphQL queries and mutations
func (h *GraphQLHandler) Handler(c fiber.Ctx) error {
	// TODO: Integrate with gqlgen
	// For now, return a placeholder response
	return c.JSON(fiber.Map{
		"data": nil,
		"errors": []fiber.Map{
			{
				"message": "GraphQL handler not yet implemented. Use /api/v1/* REST endpoints.",
			},
		},
	})
}

// Playground serves the GraphQL Playground UI
func (h *GraphQLHandler) Playground(c fiber.Ctx) error {
	html := `<!DOCTYPE html>
<html>
<head>
  <title>Riftmarket GraphQL Playground</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/graphql-playground-react/build/static/css/index.css" />
  <script src="https://cdn.jsdelivr.net/npm/graphql-playground-react/build/static/js/middleware.js"></script>
</head>
<body>
  <div id="root"></div>
  <script>
    window.addEventListener('load', function() {
      GraphQLPlayground.init(document.getElementById('root'), {
        endpoint: '/graphql',
        settings: {
          'editor.theme': 'dark',
          'editor.fontSize': 14,
          'request.credentials': 'include',
        }
      })
    })
  </script>
</body>
</html>`

	c.Set("Content-Type", "text/html")
	return c.SendString(html)
}
