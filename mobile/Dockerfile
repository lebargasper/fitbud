FROM node:20

WORKDIR /app

RUN npm install -g expo-cli @expo/ngrok

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 8081 19000 19001 19002

CMD ["sh", "-c", "npm install && npx expo start --tunnel"]