FROM node:20-alpine

# Set production environment
ENV NODE_ENV=production

WORKDIR /app

# Copy package descriptors
COPY package*.json ./

# Install packages
RUN npm ci --include=dev

# Copy the rest of the application files
COPY . .

# Build Vite client and bundle the Express server
RUN npm run build

# Expose port 3000 (standard reverse proxy port)
EXPOSE 3000

# Start the compiled production server
CMD ["npm", "start"]
EXPOSE 3000
