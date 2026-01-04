package handler

import (
	"database/sql"

	"github.com/gofiber/fiber/v2"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/service"
)

// BridgeHandler handles bridge-related HTTP requests
type BridgeHandler struct {
	service *service.BridgeService
}

// NewBridgeHandler creates a new bridge handler
func NewBridgeHandler(svc *service.BridgeService) *BridgeHandler {
	return &BridgeHandler{service: svc}
}

// ============================================================================
// Request/Response Types
// ============================================================================

type EstimateFeeRequest struct {
	SourceChainID     int    `json:"sourceChainId" validate:"required"`
	DestChainID       int    `json:"destChainId" validate:"required"`
	CollectionAddress string `json:"collectionAddress" validate:"required"`
	TokenID           string `json:"tokenId" validate:"required"`
}

type InitiateTransferRequest struct {
	SourceChainID     int    `json:"sourceChainId" validate:"required"`
	DestChainID       int    `json:"destChainId" validate:"required"`
	CollectionAddress string `json:"collectionAddress" validate:"required"`
	TokenID           string `json:"tokenId" validate:"required"`
	SenderAddress     string `json:"senderAddress" validate:"required"`
	ReceiverAddress   string `json:"receiverAddress" validate:"required"`
	LZGUID            string `json:"lzGuid"`
	SourceTxHash      string `json:"sourceTxHash"`
	NativeFee         string `json:"nativeFee"`
}

type TransferResponse struct {
	Transfer *model.BridgeTransfer `json:"transfer"`
}

type TransfersResponse struct {
	Transfers []model.BridgeTransfer `json:"transfers"`
	Limit     int                    `json:"limit"`
	Offset    int                    `json:"offset"`
}

type FeeEstimateResponse struct {
	Estimate *service.BridgeFeeEstimate `json:"estimate"`
}

type TransferStatusResponse struct {
	Status *service.TransferStatus `json:"status"`
}

type SupportedDestinationsResponse struct {
	Destinations []DestinationInfo `json:"destinations"`
}

type DestinationInfo struct {
	ChainID           int    `json:"chainId"`
	ChainName         string `json:"chainName"`
	WrappedCollection string `json:"wrappedCollection"`
}

// Chain name mapping
var chainNames = map[int]string{
	1:        "Ethereum",
	8453:     "Base",
	42161:    "Arbitrum",
	10:       "Optimism",
	137:      "Polygon",
	11155111: "Sepolia",
	84532:    "Base Sepolia",
}

// ============================================================================
// Handlers
// ============================================================================

// EstimateFee estimates the bridge fee
// POST /api/v1/bridge/estimate
func (h *BridgeHandler) EstimateFee(c *fiber.Ctx) error {
	var req EstimateFeeRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	// Check if bridge is supported
	supported, err := h.service.IsBridgeSupported(c.Context(), req.SourceChainID, req.CollectionAddress, req.DestChainID)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "internal_error",
			"message": "Failed to check bridge support",
		})
	}
	if !supported {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "bridge_not_supported",
			"message": "Bridging not supported for this collection to the destination chain",
		})
	}

	estimate, err := h.service.EstimateBridgeFee(c.Context(), req.SourceChainID, req.DestChainID)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "estimation_failed",
			"message": "Failed to estimate bridge fee",
		})
	}

	return c.JSON(FeeEstimateResponse{Estimate: estimate})
}

// InitiateTransfer creates a new bridge transfer record
// POST /api/v1/bridge/transfer
func (h *BridgeHandler) InitiateTransfer(c *fiber.Ctx) error {
	var req InitiateTransferRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	// Validate required fields
	if req.SourceChainID == 0 || req.DestChainID == 0 {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Source and destination chain IDs are required",
		})
	}
	if req.CollectionAddress == "" || req.TokenID == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Collection address and token ID are required",
		})
	}
	if req.SenderAddress == "" || req.ReceiverAddress == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Sender and receiver addresses are required",
		})
	}

	transfer := &model.BridgeTransfer{
		SourceChainID:     req.SourceChainID,
		DestChainID:       req.DestChainID,
		CollectionAddress: req.CollectionAddress,
		TokenID:           req.TokenID,
		SenderAddress:     req.SenderAddress,
		ReceiverAddress:   req.ReceiverAddress,
		Status:            "pending",
	}

	if req.LZGUID != "" {
		transfer.LZGUID = sql.NullString{String: req.LZGUID, Valid: true}
	}
	if req.SourceTxHash != "" {
		transfer.SourceTxHash = sql.NullString{String: req.SourceTxHash, Valid: true}
	}
	if req.NativeFee != "" {
		transfer.NativeFee = sql.NullString{String: req.NativeFee, Valid: true}
	}

	if err := h.service.CreateTransfer(c.Context(), transfer); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "creation_failed",
			"message": "Failed to create transfer record",
		})
	}

	return c.Status(fiber.StatusCreated).JSON(TransferResponse{Transfer: transfer})
}

// GetTransfer retrieves a transfer by ID
// GET /api/v1/bridge/transfer/:id
func (h *BridgeHandler) GetTransfer(c *fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Transfer ID is required",
		})
	}

	transfer, err := h.service.GetTransfer(c.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error":   "not_found",
				"message": "Transfer not found",
			})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "internal_error",
			"message": "Failed to retrieve transfer",
		})
	}

	return c.JSON(TransferResponse{Transfer: transfer})
}

// GetTransferStatus gets the LayerZero status for a transfer
// GET /api/v1/bridge/transfer/:id/status
func (h *BridgeHandler) GetTransferStatus(c *fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Transfer ID is required",
		})
	}

	// Get the transfer to get the LZ GUID
	transfer, err := h.service.GetTransfer(c.Context(), id)
	if err != nil {
		if err == sql.ErrNoRows {
			return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
				"error":   "not_found",
				"message": "Transfer not found",
			})
		}
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "internal_error",
			"message": "Failed to retrieve transfer",
		})
	}

	if !transfer.LZGUID.Valid || transfer.LZGUID.String == "" {
		return c.JSON(TransferStatusResponse{
			Status: &service.TransferStatus{
				Status: "PENDING",
			},
		})
	}

	status, err := h.service.GetTransferStatus(c.Context(), transfer.LZGUID.String)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "status_check_failed",
			"message": "Failed to check transfer status",
		})
	}

	// Update local status if changed
	if status.Status == "DELIVERED" && transfer.Status != "completed" {
		h.service.CompleteTransfer(c.Context(), id, status.DestTxHash)
	} else if status.Status == "FAILED" && transfer.Status != "failed" {
		h.service.FailTransfer(c.Context(), id, "LayerZero delivery failed")
	}

	return c.JSON(TransferStatusResponse{Status: status})
}

// ListUserTransfers lists transfers for a user
// GET /api/v1/bridge/transfers/:address
func (h *BridgeHandler) ListUserTransfers(c *fiber.Ctx) error {
	address := c.Params("address")
	if address == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Address is required",
		})
	}

	limit := c.QueryInt("limit", 20)
	offset := c.QueryInt("offset", 0)

	if limit > 100 {
		limit = 100
	}

	transfers, err := h.service.ListTransfersByUser(c.Context(), address, limit, offset)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "internal_error",
			"message": "Failed to list transfers",
		})
	}

	if transfers == nil {
		transfers = []model.BridgeTransfer{}
	}

	return c.JSON(TransfersResponse{
		Transfers: transfers,
		Limit:     limit,
		Offset:    offset,
	})
}

// GetSupportedDestinations lists where a collection can be bridged
// GET /api/v1/bridge/destinations/:chainId/:collection
func (h *BridgeHandler) GetSupportedDestinations(c *fiber.Ctx) error {
	chainID, err := c.ParamsInt("chainId")
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid chain ID",
		})
	}

	collection := c.Params("collection")
	if collection == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Collection address is required",
		})
	}

	mappings, err := h.service.ListSupportedDestinations(c.Context(), chainID, collection)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "internal_error",
			"message": "Failed to list supported destinations",
		})
	}

	destinations := make([]DestinationInfo, len(mappings))
	for i, m := range mappings {
		chainName := chainNames[m.WrappedChainID]
		if chainName == "" {
			chainName = "Unknown"
		}
		destinations[i] = DestinationInfo{
			ChainID:           m.WrappedChainID,
			ChainName:         chainName,
			WrappedCollection: m.WrappedCollection,
		}
	}

	return c.JSON(SupportedDestinationsResponse{Destinations: destinations})
}

// UpdateTransferLZGUID updates the LZ GUID after transaction is sent
// PATCH /api/v1/bridge/transfer/:id/guid
func (h *BridgeHandler) UpdateTransferLZGUID(c *fiber.Ctx) error {
	id := c.Params("id")
	if id == "" {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Transfer ID is required",
		})
	}

	var req struct {
		LZGUID       string `json:"lzGuid"`
		SourceTxHash string `json:"sourceTxHash"`
	}
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error":   "invalid_request",
			"message": "Invalid request body",
		})
	}

	// Update status to 'sent' when we have the GUID
	if err := h.service.UpdateTransferStatus(c.Context(), id, "sent"); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "update_failed",
			"message": "Failed to update transfer",
		})
	}

	// Get updated transfer
	transfer, err := h.service.GetTransfer(c.Context(), id)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error":   "internal_error",
			"message": "Failed to retrieve updated transfer",
		})
	}

	return c.JSON(TransferResponse{Transfer: transfer})
}
