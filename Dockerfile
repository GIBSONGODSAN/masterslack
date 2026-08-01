# Use the official Node.js image
FROM node:22-slim

# Create app directory
WORKDIR /app

# Copy package files first (better Docker caching)
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy the rest of the application
COPY . .

# Build the application (skip if your project doesn't have a build step)
RUN npm run build

# Cloud Run provides the PORT environment variable
ENV PORT=8080

EXPOSE 8080

# Start the application
CMD ["npm", "start"]