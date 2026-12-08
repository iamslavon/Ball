using Ball.Domain.Tracks;
using Microsoft.EntityFrameworkCore;

namespace Ball.Api.Persistence;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<Track> Tracks => Set<Track>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Track>(track =>
        {
            track.Property(t => t.Name).HasMaxLength(Track.MaxNameLength);
            track.HasIndex(t => t.Name).IsUnique();
            track.Ignore(t => t.IsPublished);
        });
    }
}
