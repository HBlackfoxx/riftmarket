package handler

import (
	"strconv"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/riftmarket/api/internal/middleware"
	"github.com/riftmarket/api/internal/service"
)

// OfferHandler handles offer endpoints
type OfferHandler struct {
	offerService *service.OfferService
}

// NewOfferHandler creates a new offer handler
func NewOfferHandler(offerService *service.OfferService) *OfferHandler {
	return &OfferHandler{offerService: offerService}
}

// CreateOfferRequest is the request for creating an offer
type CreateOfferRequest struct {
	ChainID           int    `json:"chainId" validate:"required"`
	CollectionAddress string `json:"collectionAddress" validate:"required"`
	TokenID           string `json:"tokenId"` // Optional for collection offers
	PaymentToken      string `json:"paymentToken" validate:"required"`
	Price             string `json:"price" validate:"required"`
	Salt              string `json:"salt" validate:"required"`
	StartTime         int64  `json:"startTime" validate:"required"`
	EndTime           int64  `json:"endTime" validate:"required"`
	OrderHash         string `json:"orderHash" validate:"required"`
	Signature         string `json:"signature" validate:"required"`
}

// Create creates a new offer
func (h *OfferHandler) Create(c fiber.Ctx) error {
	// Get maker address from auth context
	auth := middleware.GetAuthContext(c)
	if auth == nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error":   "unauthorized",
			"message": "Authentication required",
		})
	}
	makerAddress := auth.Address

	var req CreateOfferRequest
	if err := c.Bind().JSON(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	if req.ChainID == 0 || req.CollectionAddress == "" || req.Price == "" ||
		req.Salt == "" || req.OrderHash == "" || req.Signature == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_fields",
			"message": "Required fields are missing",
		})
	}

	input := service.CreateOfferInput{
		ChainID:           req.ChainID,
		CollectionAddress: req.CollectionAddress,
		TokenID:           req.TokenID,
		MakerAddress:      makerAddress,
		PaymentToken:      req.PaymentToken,
		Price:             req.Price,
		Salt:              req.Salt,
		StartTime:         time.Unix(req.StartTime, 0),
		EndTime:           time.Unix(req.EndTime, 0),
		OrderHash:         req.OrderHash,
		Signature:         req.Signature,
	}

	offer, err := h.offerService.Create(c.Context(), input)
	if err != nil {
		switch err {
		case service.ErrOfferAlreadyExists:
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{
				"error":   "offer_exists",
				"message": "Offer with this order hash already exists",
			})
		default:
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error":   "create_failed",
				"message": "Failed to create offer",
			})
		}
	}

	return c.Status(fiber.StatusCreated).JSON(offer)
}

// GetByID retrieves an offer by ID
func (h *OfferHandler) GetByID(c fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_id",
			"message": "Offer ID is required",
		})
	}

	offer, err := h.offerService.GetByID(c.Context(), id)
	if err != nil {
		if err == service.ErrOfferNotFound {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error":   "not_found",
				"message": "Offer not found",
			})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch offer",
		})
	}

	return c.JSON(offer)
}

// ListByToken lists offers for a specific token
func (h *OfferHandler) ListByToken(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	collectionAddress := c.Params("collection")
	tokenID := c.Params("tokenId")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	limit, _ := strconv.Atoi(c.Query("limit", "20"))
	offset, _ := strconv.Atoi(c.Query("offset", "0"))

	offers, err := h.offerService.ListByToken(c.Context(), chainID, collectionAddress, tokenID, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch offers",
		})
	}

	return c.JSON(fiber.Map{
		"offers": offers,
		"limit":  limit,
		"offset": offset,
	})
}

// ListByCollection lists collection offers
func (h *OfferHandler) ListByCollection(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	collectionAddress := c.Params("collection")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	limit, _ := strconv.Atoi(c.Query("limit", "20"))
	offset, _ := strconv.Atoi(c.Query("offset", "0"))

	offers, err := h.offerService.ListByCollection(c.Context(), chainID, collectionAddress, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch offers",
		})
	}

	return c.JSON(fiber.Map{
		"offers": offers,
		"limit":  limit,
		"offset": offset,
	})
}

// ListByMaker lists offers made by a specific address
func (h *OfferHandler) ListByMaker(c fiber.Ctx) error {
	makerAddress := c.Params("address")
	if makerAddress == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_address",
			"message": "Maker address is required",
		})
	}

	limit, _ := strconv.Atoi(c.Query("limit", "20"))
	offset, _ := strconv.Atoi(c.Query("offset", "0"))

	offers, err := h.offerService.ListByMaker(c.Context(), makerAddress, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "fetch_failed",
			"message": "Failed to fetch offers",
		})
	}

	return c.JSON(fiber.Map{
		"offers": offers,
		"limit":  limit,
		"offset": offset,
	})
}

// GetHighestByToken retrieves the highest offer for a token
func (h *OfferHandler) GetHighestByToken(c fiber.Ctx) error {
	chainIDStr := c.Params("chainId")
	collectionAddress := c.Params("collection")
	tokenID := c.Params("tokenId")

	chainID, err := strconv.Atoi(chainIDStr)
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_chain_id",
			"message": "Invalid chain ID",
		})
	}

	offer, err := h.offerService.GetHighestByToken(c.Context(), chainID, collectionAddress, tokenID)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error":   "not_found",
			"message": "No active offers found",
		})
	}

	return c.JSON(offer)
}

// Cancel cancels an offer
func (h *OfferHandler) Cancel(c fiber.Ctx) error {
	// Get maker address from auth context
	auth := middleware.GetAuthContext(c)
	if auth == nil {
		return c.Status(fiber.StatusUnauthorized).JSON(fiber.Map{
			"error":   "unauthorized",
			"message": "Authentication required",
		})
	}

	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "missing_id",
			"message": "Offer ID is required",
		})
	}

	err := h.offerService.Cancel(c.Context(), id, auth.Address)
	if err != nil {
		switch err {
		case service.ErrOfferNotFound:
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error":   "not_found",
				"message": "Offer not found",
			})
		case service.ErrNotOfferMaker:
			return c.Status(fiber.StatusForbidden).JSON(fiber.Map{
				"error":   "forbidden",
				"message": "You can only cancel your own offers",
			})
		case service.ErrOfferNotActive:
			return c.Status(fiber.StatusConflict).JSON(fiber.Map{
				"error":   "not_active",
				"message": "Offer is not active",
			})
		default:
			return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
				"error":   "cancel_failed",
				"message": "Failed to cancel offer",
			})
		}
	}

	return c.JSON(fiber.Map{
		"status": "cancelled",
	})
}
