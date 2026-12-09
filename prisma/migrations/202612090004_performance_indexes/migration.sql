CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
CREATE INDEX "Favorite_destinationId_userId_idx" ON "Favorite"("destinationId", "userId");
CREATE INDEX "Product_shopId_status_idx" ON "Product"("shopId", "status");
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");
