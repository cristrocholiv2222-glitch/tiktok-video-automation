FROM node:22-alpine

WORKDIR /app

# Copy package files
COPY package.json pnpm-lock.yaml ./

# Install pnpm
RUN npm install -g pnpm

# Install dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY . .

# Build the application
RUN NODE_ENV=production npm run build

# Expose port
EXPOSE 3000

# Start the application
CMD ["node", "dist/index.js"]
