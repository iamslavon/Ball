using Ball.Application.Leaderboards;
using Ball.Application.Tracks;
using Ball.Application.Tracks.Admin;
using Ball.Application.Users;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public static class DependencyInjection
{
    /// <summary>EF Core + SQLite storage. The connection string is read when the context is created, so tests can override it.</summary>
    public static IServiceCollection AddPersistence(this IServiceCollection services)
    {
        services.AddDbContext<ApplicationDbContext>((provider, options) =>
            options.UseSqlite(provider.GetRequiredService<IConfiguration>().GetConnectionString("Ball")));
        services.AddScoped<TrackRepository>();
        services.AddScoped<ITrackRepository>(provider => provider.GetRequiredService<TrackRepository>());
        services.AddScoped<ITrackStore>(provider => provider.GetRequiredService<TrackRepository>());
        services.AddScoped<IUserStore, UserRepository>();
        services.AddScoped<ILeaderboardStore, LeaderboardRepository>();
        
        return services;
    }
}
