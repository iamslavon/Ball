using Ball.Api.Data;
using Ball.Api.Endpoints;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<BallDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Ball")));

builder.Services.AddHealthChecks();

builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();

// Single-instance SQLite: apply pending migrations on startup
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<BallDbContext>().Database.Migrate();
}

app.UseCors();

app.MapHealthChecks("/health");
app.MapTrackEndpoints();

app.Run();
