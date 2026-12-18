-- CreateEnum
CREATE TYPE "SocialPlatform" AS ENUM ('facebook', 'tiktok');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('queued', 'submitting', 'processing', 'published', 'failed', 'unknown');

-- CreateTable
CREATE TABLE "Product" (
    "id" UUID NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "price" DECIMAL(14,2) NOT NULL,
    "currency" VARCHAR(3) NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "photo" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Campaign" (
    "id" UUID NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "productId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "copyId" UUID NOT NULL,
    "copyingUntil" TIMESTAMPTZ,
    "chatId" UUID,
    "version" INTEGER NOT NULL DEFAULT 0,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Campaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignRevision" (
    "id" UUID NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "campaignId" UUID NOT NULL,
    "chatId" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "content" JSONB NOT NULL,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CampaignRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialConnection" (
    "id" UUID NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "accountId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "encryptedToken" TEXT NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,
    "disconnectedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SocialConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SocialOAuthState" (
    "hash" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "platform" "SocialPlatform" NOT NULL,
    "expiresAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "SocialOAuthState_pkey" PRIMARY KEY ("hash")
);

-- CreateTable
CREATE TABLE "Publication" (
    "id" UUID NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "revisionId" UUID NOT NULL,
    "connectionId" UUID NOT NULL,
    "status" "PublicationStatus" NOT NULL DEFAULT 'queued',
    "submissionId" TEXT,
    "postId" TEXT,
    "error" TEXT,
    "leaseUntil" TIMESTAMPTZ,
    "mediaExpiresAt" TIMESTAMPTZ NOT NULL,
    "createdAt" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "Publication_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Product_workspaceId_updatedAt_idx" ON "Product"("workspaceId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Product_id_workspaceId_key" ON "Product"("id", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_workspaceId_sku_key" ON "Product"("workspaceId", "sku");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_copyId_key" ON "Campaign"("copyId");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_chatId_key" ON "Campaign"("chatId");

-- CreateIndex
CREATE INDEX "Campaign_workspaceId_createdAt_idx" ON "Campaign"("workspaceId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_id_workspaceId_key" ON "Campaign"("id", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_id_chatId_workspaceId_key" ON "Campaign"("id", "chatId", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_chatId_workspaceId_key" ON "Campaign"("chatId", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "Campaign_workspaceId_idempotencyKey_key" ON "Campaign"("workspaceId", "idempotencyKey");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignRevision_id_workspaceId_key" ON "CampaignRevision"("id", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "CampaignRevision_campaignId_version_key" ON "CampaignRevision"("campaignId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "SocialConnection_id_workspaceId_key" ON "SocialConnection"("id", "workspaceId");

-- CreateIndex
CREATE UNIQUE INDEX "SocialConnection_workspaceId_platform_accountId_key" ON "SocialConnection"("workspaceId", "platform", "accountId");

-- CreateIndex
CREATE INDEX "Publication_workspaceId_status_idx" ON "Publication"("workspaceId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "Publication_revisionId_connectionId_key" ON "Publication"("revisionId", "connectionId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_productId_workspaceId_fkey" FOREIGN KEY ("productId", "workspaceId") REFERENCES "Product"("id", "workspaceId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Campaign" ADD CONSTRAINT "Campaign_chatId_workspaceId_fkey" FOREIGN KEY ("chatId", "workspaceId") REFERENCES "Chat"("id", "workspaceId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "CampaignRevision" ADD CONSTRAINT "CampaignRevision_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignRevision" ADD CONSTRAINT "CampaignRevision_campaignId_chatId_workspaceId_fkey" FOREIGN KEY ("campaignId", "chatId", "workspaceId") REFERENCES "Campaign"("id", "chatId", "workspaceId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "CampaignRevision" ADD CONSTRAINT "CampaignRevision_assetId_chatId_fkey" FOREIGN KEY ("assetId", "chatId") REFERENCES "Asset"("id", "chatId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "SocialConnection" ADD CONSTRAINT "SocialConnection_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SocialOAuthState" ADD CONSTRAINT "SocialOAuthState_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_revisionId_workspaceId_fkey" FOREIGN KEY ("revisionId", "workspaceId") REFERENCES "CampaignRevision"("id", "workspaceId") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "Publication" ADD CONSTRAINT "Publication_connectionId_workspaceId_fkey" FOREIGN KEY ("connectionId", "workspaceId") REFERENCES "SocialConnection"("id", "workspaceId") ON DELETE NO ACTION ON UPDATE NO ACTION;


ALTER TABLE "Product" ADD CONSTRAINT "Product_price_nonnegative" CHECK ("price" >= 0);
ALTER TABLE "CampaignRevision" ADD CONSTRAINT "Revision_approval_pair" CHECK (("approvedBy" IS NULL) = ("approvedAt" IS NULL));
