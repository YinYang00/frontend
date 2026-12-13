# Imaginea de productie a interfetei (YT-121): build-ul Vite, servit de Nginx,
# care trimite si cererile /api/ spre backend. Aplicatia si API-ul sunt astfel
# pe aceeasi adresa, deci nu e nevoie de CORS.

# Etapa 1: build-ul cu Node.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# --ignore-scripts: hook-urile git (husky) nu au ce cauta in imagine.
RUN npm ci --ignore-scripts
COPY . .
# Adresa relativa: interfata cere API-ul de la serverul de pe care s-a incarcat.
ENV VITE_API_URL=/api/v1
RUN npm run build

# Etapa 2: doar fisierele statice si Nginx.
FROM nginx:1.27-alpine
# Adresa backend-ului, inlocuita in configurare la pornirea containerului.
ENV BACKEND_URL=http://backend:3000
COPY docker/nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
