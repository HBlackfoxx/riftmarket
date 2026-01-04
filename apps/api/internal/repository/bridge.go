package repository

import (
	"context"
	"database/sql"

	"github.com/riftmarket/api/internal/model"
)

// BridgeRepository handles bridge data operations
type BridgeRepository struct {
	db *sql.DB
}

// NewBridgeRepository creates a new bridge repository
func NewBridgeRepository(db *sql.DB) *BridgeRepository {
	return &BridgeRepository{db: db}
}

// ============================================================================
// Bridge Transfers
// ============================================================================

// CreateTransfer creates a new bridge transfer record
func (r *BridgeRepository) CreateTransfer(ctx context.Context, transfer *model.BridgeTransfer) error {
	query := `
		INSERT INTO bridge_transfers (
			source_chain_id, dest_chain_id, collection_address, token_id,
			sender_address, receiver_address, lz_guid, source_tx_hash, native_fee, status
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
		RETURNING id, created_at, updated_at
	`

	return r.db.QueryRowContext(ctx, query,
		transfer.SourceChainID,
		transfer.DestChainID,
		transfer.CollectionAddress,
		transfer.TokenID,
		transfer.SenderAddress,
		transfer.ReceiverAddress,
		transfer.LZGUID,
		transfer.SourceTxHash,
		transfer.NativeFee,
		transfer.Status,
	).Scan(&transfer.ID, &transfer.CreatedAt, &transfer.UpdatedAt)
}

// GetTransferByID retrieves a transfer by ID
func (r *BridgeRepository) GetTransferByID(ctx context.Context, id string) (*model.BridgeTransfer, error) {
	query := `
		SELECT id, source_chain_id, dest_chain_id, collection_address, token_id,
			sender_address, receiver_address, lz_guid, source_tx_hash, dest_tx_hash,
			status, native_fee, error_message, created_at, updated_at, completed_at
		FROM bridge_transfers
		WHERE id = $1
	`

	var transfer model.BridgeTransfer
	err := r.db.QueryRowContext(ctx, query, id).Scan(
		&transfer.ID,
		&transfer.SourceChainID,
		&transfer.DestChainID,
		&transfer.CollectionAddress,
		&transfer.TokenID,
		&transfer.SenderAddress,
		&transfer.ReceiverAddress,
		&transfer.LZGUID,
		&transfer.SourceTxHash,
		&transfer.DestTxHash,
		&transfer.Status,
		&transfer.NativeFee,
		&transfer.ErrorMessage,
		&transfer.CreatedAt,
		&transfer.UpdatedAt,
		&transfer.CompletedAt,
	)
	if err != nil {
		return nil, err
	}
	return &transfer, nil
}

// GetTransferByLZGUID retrieves a transfer by LayerZero GUID
func (r *BridgeRepository) GetTransferByLZGUID(ctx context.Context, guid string) (*model.BridgeTransfer, error) {
	query := `
		SELECT id, source_chain_id, dest_chain_id, collection_address, token_id,
			sender_address, receiver_address, lz_guid, source_tx_hash, dest_tx_hash,
			status, native_fee, error_message, created_at, updated_at, completed_at
		FROM bridge_transfers
		WHERE lz_guid = $1
	`

	var transfer model.BridgeTransfer
	err := r.db.QueryRowContext(ctx, query, guid).Scan(
		&transfer.ID,
		&transfer.SourceChainID,
		&transfer.DestChainID,
		&transfer.CollectionAddress,
		&transfer.TokenID,
		&transfer.SenderAddress,
		&transfer.ReceiverAddress,
		&transfer.LZGUID,
		&transfer.SourceTxHash,
		&transfer.DestTxHash,
		&transfer.Status,
		&transfer.NativeFee,
		&transfer.ErrorMessage,
		&transfer.CreatedAt,
		&transfer.UpdatedAt,
		&transfer.CompletedAt,
	)
	if err != nil {
		return nil, err
	}
	return &transfer, nil
}

// ListTransfersBySender lists transfers by sender address
func (r *BridgeRepository) ListTransfersBySender(ctx context.Context, address string, limit, offset int) ([]model.BridgeTransfer, error) {
	query := `
		SELECT id, source_chain_id, dest_chain_id, collection_address, token_id,
			sender_address, receiver_address, lz_guid, source_tx_hash, dest_tx_hash,
			status, native_fee, error_message, created_at, updated_at, completed_at
		FROM bridge_transfers
		WHERE sender_address = $1
		ORDER BY created_at DESC
		LIMIT $2 OFFSET $3
	`

	rows, err := r.db.QueryContext(ctx, query, address, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transfers []model.BridgeTransfer
	for rows.Next() {
		var t model.BridgeTransfer
		if err := rows.Scan(
			&t.ID,
			&t.SourceChainID,
			&t.DestChainID,
			&t.CollectionAddress,
			&t.TokenID,
			&t.SenderAddress,
			&t.ReceiverAddress,
			&t.LZGUID,
			&t.SourceTxHash,
			&t.DestTxHash,
			&t.Status,
			&t.NativeFee,
			&t.ErrorMessage,
			&t.CreatedAt,
			&t.UpdatedAt,
			&t.CompletedAt,
		); err != nil {
			return nil, err
		}
		transfers = append(transfers, t)
	}
	return transfers, nil
}

// ListTransfersByReceiver lists transfers by receiver address
func (r *BridgeRepository) ListTransfersByReceiver(ctx context.Context, address string, limit, offset int) ([]model.BridgeTransfer, error) {
	query := `
		SELECT id, source_chain_id, dest_chain_id, collection_address, token_id,
			sender_address, receiver_address, lz_guid, source_tx_hash, dest_tx_hash,
			status, native_fee, error_message, created_at, updated_at, completed_at
		FROM bridge_transfers
		WHERE receiver_address = $1
		ORDER BY created_at DESC
		LIMIT $2 OFFSET $3
	`

	rows, err := r.db.QueryContext(ctx, query, address, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var transfers []model.BridgeTransfer
	for rows.Next() {
		var t model.BridgeTransfer
		if err := rows.Scan(
			&t.ID,
			&t.SourceChainID,
			&t.DestChainID,
			&t.CollectionAddress,
			&t.TokenID,
			&t.SenderAddress,
			&t.ReceiverAddress,
			&t.LZGUID,
			&t.SourceTxHash,
			&t.DestTxHash,
			&t.Status,
			&t.NativeFee,
			&t.ErrorMessage,
			&t.CreatedAt,
			&t.UpdatedAt,
			&t.CompletedAt,
		); err != nil {
			return nil, err
		}
		transfers = append(transfers, t)
	}
	return transfers, nil
}

// UpdateTransferStatus updates the status of a transfer
func (r *BridgeRepository) UpdateTransferStatus(ctx context.Context, id, status string) error {
	query := `UPDATE bridge_transfers SET status = $2 WHERE id = $1`
	_, err := r.db.ExecContext(ctx, query, id, status)
	return err
}

// UpdateTransferDestTxHash updates the destination tx hash
func (r *BridgeRepository) UpdateTransferDestTxHash(ctx context.Context, id, txHash string) error {
	query := `UPDATE bridge_transfers SET dest_tx_hash = $2 WHERE id = $1`
	_, err := r.db.ExecContext(ctx, query, id, txHash)
	return err
}

// UpdateTransferCompleted marks transfer as completed
func (r *BridgeRepository) UpdateTransferCompleted(ctx context.Context, id, destTxHash string) error {
	query := `
		UPDATE bridge_transfers
		SET status = 'completed', dest_tx_hash = $2, completed_at = NOW()
		WHERE id = $1
	`
	_, err := r.db.ExecContext(ctx, query, id, destTxHash)
	return err
}

// UpdateTransferFailed marks transfer as failed with error message
func (r *BridgeRepository) UpdateTransferFailed(ctx context.Context, id, errorMsg string) error {
	query := `UPDATE bridge_transfers SET status = 'failed', error_message = $2 WHERE id = $1`
	_, err := r.db.ExecContext(ctx, query, id, errorMsg)
	return err
}

// ============================================================================
// Collection Mappings
// ============================================================================

// CreateCollectionMapping creates a new collection mapping
func (r *BridgeRepository) CreateCollectionMapping(ctx context.Context, mapping *model.BridgeCollectionMapping) error {
	query := `
		INSERT INTO bridge_collection_mappings (
			original_chain_id, original_collection, wrapped_chain_id, wrapped_collection, is_active
		) VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at, updated_at
	`

	return r.db.QueryRowContext(ctx, query,
		mapping.OriginalChainID,
		mapping.OriginalCollection,
		mapping.WrappedChainID,
		mapping.WrappedCollection,
		mapping.IsActive,
	).Scan(&mapping.ID, &mapping.CreatedAt, &mapping.UpdatedAt)
}

// GetCollectionMapping gets the wrapped collection for an original collection and destination chain
func (r *BridgeRepository) GetCollectionMapping(ctx context.Context, originalChainID int, originalCollection string, wrappedChainID int) (*model.BridgeCollectionMapping, error) {
	query := `
		SELECT id, original_chain_id, original_collection, wrapped_chain_id, wrapped_collection,
			is_active, created_at, updated_at
		FROM bridge_collection_mappings
		WHERE original_chain_id = $1 AND original_collection = $2 AND wrapped_chain_id = $3 AND is_active = true
	`

	var mapping model.BridgeCollectionMapping
	err := r.db.QueryRowContext(ctx, query, originalChainID, originalCollection, wrappedChainID).Scan(
		&mapping.ID,
		&mapping.OriginalChainID,
		&mapping.OriginalCollection,
		&mapping.WrappedChainID,
		&mapping.WrappedCollection,
		&mapping.IsActive,
		&mapping.CreatedAt,
		&mapping.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &mapping, nil
}

// ListCollectionMappings lists all mappings for an original collection
func (r *BridgeRepository) ListCollectionMappings(ctx context.Context, originalChainID int, originalCollection string) ([]model.BridgeCollectionMapping, error) {
	query := `
		SELECT id, original_chain_id, original_collection, wrapped_chain_id, wrapped_collection,
			is_active, created_at, updated_at
		FROM bridge_collection_mappings
		WHERE original_chain_id = $1 AND original_collection = $2 AND is_active = true
		ORDER BY wrapped_chain_id
	`

	rows, err := r.db.QueryContext(ctx, query, originalChainID, originalCollection)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var mappings []model.BridgeCollectionMapping
	for rows.Next() {
		var m model.BridgeCollectionMapping
		if err := rows.Scan(
			&m.ID,
			&m.OriginalChainID,
			&m.OriginalCollection,
			&m.WrappedChainID,
			&m.WrappedCollection,
			&m.IsActive,
			&m.CreatedAt,
			&m.UpdatedAt,
		); err != nil {
			return nil, err
		}
		mappings = append(mappings, m)
	}
	return mappings, nil
}

// SetCollectionMappingActive activates/deactivates a mapping
func (r *BridgeRepository) SetCollectionMappingActive(ctx context.Context, id string, isActive bool) error {
	query := `UPDATE bridge_collection_mappings SET is_active = $2 WHERE id = $1`
	_, err := r.db.ExecContext(ctx, query, id, isActive)
	return err
}
