FROM node:20-slim

WORKDIR /app

# Copy package definitions
COPY package*.json ./

# Install dependencies using legacy peer deps for React 19 compatibility
RUN npm install --legacy-peer-deps

# Copy codebase
COPY . .

# Expose Vite port
EXPOSE 5173

# Run Vite dev server exposed to host network
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
