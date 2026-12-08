using Ball.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Endpoints;

public static class TrackEndpoints
{
    public static IEndpointRouteBuilder MapTrackEndpoints(this IEndpointRouteBuilder app)
    {
        var tracks = app.MapGroup("/api/tracks");

        tracks.MapGet("/", async (BallDbContext db) =>
            await db.Tracks.AsNoTracking()
                .OrderBy(t => t.Name)
                .Select(t => new { t.Id, t.Name, t.UpdatedAt })
                .ToListAsync());

        tracks.MapGet("/{id:int}", async (int id, BallDbContext db) =>
            await db.Tracks.AsNoTracking().FirstOrDefaultAsync(t => t.Id == id) is { } track
                ? Results.Ok(track)
                : Results.NotFound());

        return app;
    }
}
