-- CreateTable
CREATE TABLE "CarbonIntensity" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "region" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "carbonGperKwh" REAL NOT NULL,
    "renewablePct" REAL NOT NULL,
    "gridSource" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CloudAccount" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "provider" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "accountName" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'STAGING',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastScanAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CloudResource" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "externalId" TEXT NOT NULL,
    "name" TEXT,
    "provider" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "service" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "cloudAccountId" TEXT NOT NULL,
    "environment" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "status" TEXT NOT NULL DEFAULT 'RUNNING',
    "cpuUtilization" REAL,
    "memoryUtilization" REAL,
    "monthlyCostUsd" REAL,
    "carbonKgPerMonth" REAL,
    "energyKwhPerMonth" REAL,
    "pue" REAL NOT NULL DEFAULT 1.2,
    "classification" TEXT NOT NULL DEFAULT 'UNKNOWN',
    "wasteScore" REAL NOT NULL DEFAULT 0,
    "zombieScore" REAL NOT NULL DEFAULT 0,
    "idleScore" REAL NOT NULL DEFAULT 0,
    "greenScore" REAL NOT NULL DEFAULT 50,
    "tags" TEXT,
    "regionCarbonIntensity" REAL,
    "renewableEnergyPct" REAL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CloudResource_cloudAccountId_fkey" FOREIGN KEY ("cloudAccountId") REFERENCES "CloudAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EmissionRecord" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "resourceId" TEXT,
    "accountId" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "carbonKg" REAL NOT NULL,
    "energyKwh" REAL,
    "region" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "department" TEXT,
    "description" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "EmissionRecord_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "CloudResource" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "EmissionRecord_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CloudAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "CarbonBudget" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT,
    "department" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "annualBudgetKg" REAL NOT NULL,
    "currentUsageKg" REAL NOT NULL DEFAULT 0,
    "alertThresholdPct" REAL NOT NULL DEFAULT 80,
    "period" TEXT NOT NULL,
    "isHardLimit" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CarbonBudget_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CloudAccount" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WorkloadPlacement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "accountId" TEXT NOT NULL,
    "workloadName" TEXT NOT NULL,
    "workloadType" TEXT NOT NULL,
    "currentRegion" TEXT NOT NULL,
    "optimalRegion" TEXT,
    "currentCarbonKg" REAL NOT NULL,
    "optimalCarbonKg" REAL,
    "potentialSavingKg" REAL NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ANALYZED',
    "scheduledMove" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WorkloadPlacement_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "CloudAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "OptimizationAction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cloudAccountId" TEXT NOT NULL,
    "resourceId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "strategy" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "aiDecision" TEXT NOT NULL,
    "aiConfidence" REAL NOT NULL DEFAULT 0,
    "guardrailCheck" TEXT NOT NULL,
    "costSavingUsd" REAL,
    "carbonSavedKg" REAL,
    "energySavedKwh" REAL,
    "executedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OptimizationAction_cloudAccountId_fkey" FOREIGN KEY ("cloudAccountId") REFERENCES "CloudAccount" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "OptimizationAction_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "CloudResource" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HardwareLifecycle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assetTag" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "manufacturer" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "serialNumber" TEXT,
    "purchaseDate" DATETIME NOT NULL,
    "purchaseCost" REAL,
    "estimatedLifespanYears" INTEGER NOT NULL DEFAULT 4,
    "currentAge" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "embodiedCarbonKg" REAL NOT NULL DEFAULT 0,
    "reuseCount" INTEGER NOT NULL DEFAULT 0,
    "recycledKg" REAL NOT NULL DEFAULT 0,
    "eWasteKg" REAL NOT NULL DEFAULT 0,
    "department" TEXT,
    "location" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ComplianceReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "framework" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "totalScope1Kg" REAL NOT NULL DEFAULT 0,
    "totalScope2Kg" REAL NOT NULL DEFAULT 0,
    "totalScope3Kg" REAL NOT NULL DEFAULT 0,
    "totalCarbonKg" REAL NOT NULL DEFAULT 0,
    "totalRenewablePct" REAL NOT NULL DEFAULT 0,
    "reductionPct" REAL NOT NULL DEFAULT 0,
    "complianceStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "htmlContent" TEXT
);

-- CreateTable
CREATE TABLE "DeploymentGate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "projectName" TEXT NOT NULL,
    "commitSha" TEXT,
    "branch" TEXT,
    "carbonScore" REAL NOT NULL,
    "estimatedCarbonKg" REAL NOT NULL,
    "recommendation" TEXT NOT NULL,
    "reasons" TEXT NOT NULL,
    "deployed" BOOLEAN NOT NULL DEFAULT false,
    "overriddenBy" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SustainabilityScore" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "department" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "overallScore" REAL NOT NULL,
    "energyScore" REAL NOT NULL,
    "carbonScore" REAL NOT NULL,
    "wasteScore" REAL NOT NULL,
    "circularScore" REAL NOT NULL,
    "complianceScore" REAL NOT NULL,
    "rank" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "service" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "actor" TEXT NOT NULL DEFAULT 'system'
);

-- CreateIndex
CREATE INDEX "CarbonIntensity_region_timestamp_idx" ON "CarbonIntensity"("region", "timestamp");

-- CreateIndex
CREATE INDEX "CarbonIntensity_provider_idx" ON "CarbonIntensity"("provider");

-- CreateIndex
CREATE UNIQUE INDEX "CloudAccount_provider_accountId_key" ON "CloudAccount"("provider", "accountId");

-- CreateIndex
CREATE INDEX "CloudResource_classification_idx" ON "CloudResource"("classification");

-- CreateIndex
CREATE INDEX "CloudResource_greenScore_idx" ON "CloudResource"("greenScore");

-- CreateIndex
CREATE UNIQUE INDEX "CloudResource_provider_externalId_region_key" ON "CloudResource"("provider", "externalId", "region");

-- CreateIndex
CREATE INDEX "EmissionRecord_scope_period_idx" ON "EmissionRecord"("scope", "period");

-- CreateIndex
CREATE INDEX "EmissionRecord_accountId_period_idx" ON "EmissionRecord"("accountId", "period");

-- CreateIndex
CREATE INDEX "EmissionRecord_department_idx" ON "EmissionRecord"("department");

-- CreateIndex
CREATE UNIQUE INDEX "CarbonBudget_department_period_key" ON "CarbonBudget"("department", "period");

-- CreateIndex
CREATE INDEX "WorkloadPlacement_status_idx" ON "WorkloadPlacement"("status");

-- CreateIndex
CREATE INDEX "WorkloadPlacement_currentRegion_idx" ON "WorkloadPlacement"("currentRegion");

-- CreateIndex
CREATE INDEX "OptimizationAction_status_idx" ON "OptimizationAction"("status");

-- CreateIndex
CREATE INDEX "OptimizationAction_resourceId_idx" ON "OptimizationAction"("resourceId");

-- CreateIndex
CREATE UNIQUE INDEX "HardwareLifecycle_assetTag_key" ON "HardwareLifecycle"("assetTag");

-- CreateIndex
CREATE INDEX "HardwareLifecycle_status_idx" ON "HardwareLifecycle"("status");

-- CreateIndex
CREATE INDEX "HardwareLifecycle_category_idx" ON "HardwareLifecycle"("category");

-- CreateIndex
CREATE INDEX "HardwareLifecycle_department_idx" ON "HardwareLifecycle"("department");

-- CreateIndex
CREATE UNIQUE INDEX "ComplianceReport_framework_period_key" ON "ComplianceReport"("framework", "period");

-- CreateIndex
CREATE INDEX "DeploymentGate_projectName_idx" ON "DeploymentGate"("projectName");

-- CreateIndex
CREATE INDEX "DeploymentGate_recommendation_idx" ON "DeploymentGate"("recommendation");

-- CreateIndex
CREATE UNIQUE INDEX "SustainabilityScore_department_period_key" ON "SustainabilityScore"("department", "period");

-- CreateIndex
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");

-- CreateIndex
CREATE INDEX "AuditLog_service_action_idx" ON "AuditLog"("service", "action");
