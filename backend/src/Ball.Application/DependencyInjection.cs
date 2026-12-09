using Ball.Application.Auth;
using Ball.Application.Leaderboards;
using Ball.Application.Tracks;
using Ball.Application.Tracks.Admin;
using Ball.Application.Users;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.DependencyInjection;

namespace Ball.Application;

public static class DependencyInjection
{
    /// <summary>Registers the use-case handlers. Persistence (e.g. <see cref="ITrackRepository"/>) is registered by the host.</summary>
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<ListTracksHandler>();
        services.AddScoped<GetTrackHandler>();
        services.AddScoped<ListAllTracksHandler>();
        services.AddScoped<GetAdminTrackHandler>();
        services.AddScoped<CreateTrackHandler>();
        services.AddScoped<UpdateTrackHandler>();
        services.AddScoped<PublishTrackHandler>();
        services.AddScoped<SignInWithGoogleHandler>();
        services.AddScoped<GetProfileHandler>();
        services.AddScoped<ChangeNicknameHandler>();
        services.AddScoped<SubmitTimeHandler>();
        services.AddScoped<GetTrackTimeHandler>();
        services.AddScoped<ListMyTrackTimesHandler>();
        services.TryAddSingleton(TimeProvider.System);
        return services;
    }
}
