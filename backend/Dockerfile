FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY src/Ball.Domain/Ball.Domain.csproj src/Ball.Domain/
COPY src/Ball.Application/Ball.Application.csproj src/Ball.Application/
COPY src/Ball.Api/Ball.Api.csproj src/Ball.Api/
RUN dotnet restore src/Ball.Api/Ball.Api.csproj
COPY src/ src/
RUN dotnet publish src/Ball.Api/Ball.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
# SQLite file lives on a volume so it survives container rebuilds
RUN mkdir /data && chown $APP_UID /data
USER $APP_UID
ENV ConnectionStrings__Ball="Data Source=/data/ball.db"
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Ball.Api.dll"]
